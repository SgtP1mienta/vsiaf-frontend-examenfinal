import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { AuthService } from '@core/auth/auth.service';
import { AboutDialog } from './about-dialog/about-dialog';
import { ENTIDADES_VSIAF, EntidadVsiaf } from '../core/data/vsiaf-catalogos';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterOutlet } from '@angular/router';

interface MenuItem {
  label: string;
  /** Índice de la letra subrayada (atajo). */
  mnemonic: number;
  action?: 'logout';
  route?: string;
}

@Component({
  selector: 'app-layout',
  imports: [CommonModule, FormsModule, RouterOutlet, AboutDialog],
  templateUrl: './layout.html',
  styleUrl: './layout.scss',
})
export class Layout implements OnInit, OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly session = this.auth.session;
  protected readonly sidebarOpen = signal(false);
  protected readonly aboutOpen = signal(false);
  protected readonly active = signal<string | null>(null);

  protected unidadActiva: string =
    localStorage.getItem('vsiaf_unidad_activa') || 'SIN SELECCIONAR';
    entidades = ENTIDADES_VSIAF;
entidadActiva: EntidadVsiaf | null = JSON.parse(localStorage.getItem('vsiaf_entidad_activa') || 'null');
mostrarModalEntidad = !this.entidadActiva;
entidadCodigoSeleccionada = this.entidadActiva?.codigo || '0016';

get entidadPreview(): EntidadVsiaf | undefined {
  return this.entidades.find((e) => e.codigo === this.entidadCodigoSeleccionada);
}

confirmarEntidad(): void {
  const elegida = this.entidadPreview;
  if (!elegida) return;
  this.entidadActiva = elegida;
  localStorage.setItem('vsiaf_entidad_activa', JSON.stringify(elegida));
  this.mostrarModalEntidad = false;
}

  private readonly onUnidadCambiada = () => {
    this.unidadActiva =
      localStorage.getItem('vsiaf_unidad_activa') || 'SIN SELECCIONAR';
  };

  private static readonly THEMES = [
    '1.PNG',
    '2.PNG',
    '3.PNG',
    '4.PNG',
    '5.PNG',
    '6.png',
    '7.PNG',
    '8.PNG',
    '9.PNG',
  ];

  protected readonly headerBackground = `url('assets/images/barravsiaf.jpg')`;

  protected readonly background = `url('assets/images/themes/${
    Layout.THEMES[Math.floor(Math.random() * Layout.THEMES.length)]
  }')`;

  protected readonly menu: MenuItem[] = [
    { label: 'Activos Fijos', mnemonic: 0, route: '/activos-fijos' },
    { label: 'Grupos y Auxiliares', mnemonic: 0, route: '/grupos-auxiliares' },
    { label: 'Oficinas y Responsables', mnemonic: 0, route: '/oficinas-responsables' },
    { label: 'Generar Reportes', mnemonic: 8, route: '/reportes' },
    { label: 'Administradores', mnemonic: 1, route: '/administradores' },
    { label: 'Iniciar sesión', mnemonic: 0, action: 'logout' },
    { label: 'Respaldos BD', mnemonic: 10, route: '/respaldos-bd' },
    { label: 'Administrar Unidad', mnemonic: 1, route: '/administrar-unidad' },
    { label: 'Localizacion BD', mnemonic: 0, route: '/localizacion-bd' },
  ];

  ngOnInit(): void {
    window.addEventListener('vsiaf-unidad-cambiada', this.onUnidadCambiada);
    const savedEntidad = localStorage.getItem('vsiaf_entidad_activa');
    if (savedEntidad) {
      this.entidadActiva = JSON.parse(savedEntidad);
    } else {
      // Primera vez: obliga a escoger la Entidad
      this.mostrarSelectorEntidad = true;
    }
  }

  ngOnDestroy(): void {
    window.removeEventListener('vsiaf-unidad-cambiada', this.onUnidadCambiada);
  }

  protected toggleSidebar(): void {
    this.sidebarOpen.update((open) => !open);
  }



  protected logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }
  protected mostrarSelectorEntidad = false;
  protected filtroEntidad = '';

  // Catálogo base (replica entidades.dbf; luego lo podemos cargar desde PostgreSQL)
  protected readonly catalogoEntidades = [
    { codigo: '16', nombre: 'Ministerio de Educación' },
    { codigo: '143', nombre: 'Universidad Autónoma Tomás Frías' },
    { codigo: '35', nombre: 'Ministerio de Economía y Finanzas Públicas' },
    { codigo: '46', nombre: 'Ministerio de Salud y Deportes' },
    { codigo: '141', nombre: 'Universidad Mayor de San Andrés' },
    { codigo: '142', nombre: 'Universidad Mayor de San Simón' },
    { codigo: '144', nombre: 'Universidad Técnica de Oruro' },
    { codigo: '905', nombre: 'Gobierno Autónomo Departamental de Potosí' },
    { codigo: '1501', nombre: 'Gobierno Autónomo Municipal de Potosí' },
  ];

  protected get entidadesFiltradas() {
    const q = this.filtroEntidad.trim().toLowerCase();
    if (!q) return this.catalogoEntidades;
    return this.catalogoEntidades.filter(
      (e) => e.codigo.toLowerCase().includes(q) || e.nombre.toLowerCase().includes(q)
    );
  }

  protected seleccionarEntidad(ent: { codigo: string; nombre: string }): void {
    localStorage.setItem('vsiaf_entidad_activa', JSON.stringify(ent));
    this.mostrarSelectorEntidad = false;
  }

  protected abrirSelectorEntidad(): void {
    this.filtroEntidad = '';
    this.mostrarSelectorEntidad = true;
  }
  protected select(item: MenuItem): void {
    if (item.action === 'logout') {
      this.logout();
      return;
    }

    const modulosRequierenUnidad = [
      '/activos-fijos',
      '/grupos-auxiliares',
      '/oficinas-responsables',
      '/reportes',
    ];

    if (
      item.route &&
      modulosRequierenUnidad.includes(item.route) &&
      (!this.unidadActiva || this.unidadActiva === 'SIN SELECCIONAR')
    ) {
      alert('Debe crear o seleccionar una Unidad Administrativa antes de trabajar en este módulo.');
      this.router.navigateByUrl('/administrar-unidad');
      return;
    }

    this.active.set(item.label);
    this.sidebarOpen.set(false);

    if (item.route) {
      this.router.navigateByUrl(item.route);
    }
  }
}

// Dentro de la clase Layout:

