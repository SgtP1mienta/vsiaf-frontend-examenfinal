import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';

interface ReporteGenerado {
  titulo: string;
  columnas: string[];
  filas: (string | number)[][];
  fecha: string;
  totalRegistros: number;
}

@Component({
  selector: 'app-modulo-vista',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './modulo-vista.html',
  styleUrls: ['./modulo-vista.scss']
})
export class ModuloVistaComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  private readonly STORAGE_KEY = 'vsiaf_modulos_data_v1';

  modulo = '';
  mensaje = '';

  // 1. ACTIVOS FIJOS
  activos = [
    {
      codigo: 'UATF-001',
      descripcion: 'Sillón Ejecutivo Giratorio Rodante Hidráulico',
      grupo: 'Muebles y Enseres de Oficina',
      auxiliar: 'SILLÓN',
      oficina: 'Dirección de Carrera',
      responsable: 'Ing. Ditmar Castro',
      estadoActivo: 'Bueno',
      orgFinanciador: '111 - Tesoro General de la Nación',
      costoInicial: 1380,
      fechaIncorp: '2026-03-10',
      estadoRegistro: 'APROBADO' as 'ELABORADO' | 'APROBADO'
    }
  ];
  nuevoActivo = {
    codigo: '',
    descripcion: '',
    grupo: 'Muebles y Enseres de Oficina',
    auxiliar: 'ESCRITORIO',
    oficina: 'Dirección de Carrera',
    responsable: 'Ing. Ditmar Castro',
    estadoActivo: 'Bueno',
    orgFinanciador: '111 - Tesoro General de la Nación',
    costoInicial: 0,
    fechaIncorp: '2026-11-27'
  };

  // 2. GRUPOS Y AUXILIARES
  gruposContables = [
    { codigo: 1, nombre: 'EDIFICACIONES', vidaUtil: 40, deprecia: true, actualiza: true, auxiliares: ['EDIFICIO (S)', 'AULAS'] },
    { codigo: 2, nombre: 'MUEBLES Y ENSERES DE OFICINA', vidaUtil: 10, deprecia: true, actualiza: true, auxiliares: ['ESCRITORIO', 'SILLÓN', 'ESTANTE'] },
    { codigo: 3, nombre: 'MAQUINARIA EN GENERAL', vidaUtil: 8, deprecia: true, actualiza: true, auxiliares: ['GENERADOR ELÉCTRICO'] },
    { codigo: 4, nombre: 'EQUIPOS DE COMPUTACIÓN', vidaUtil: 4, deprecia: true, actualiza: true, auxiliares: ['COMPUTADORA DE ESCRITORIO', 'IMPRESORA', 'PROYECTOR'] }
  ];
  grupoSeleccionado = this.gruposContables[1];
  nuevoAuxiliar = '';

  // 3. OFICINAS Y RESPONSABLES
  oficinas = [
    {
      codigo: 1,
      nombre: 'Dirección de Carrera',
      observacion: 'Bloque Central',
      estado: 'ACTIVO' as 'ACTIVO' | 'INACTIVO',
      responsables: [
        { codigo: 1, nombre: 'Ing. Ditmar Castro', cargo: 'Docente', ci: '5541230', expedido: 'PT', estado: 'ACTIVO' as 'ACTIVO' | 'INACTIVO' }
      ]
    }
  ];
  oficinaActiva = this.oficinas[0];
  nuevaOficina = { nombre: '', observacion: '' };
  nuevoResponsable = { nombre: '', cargo: '', ci: '', expedido: 'PT' };

  // 4. GENERAR REPORTES
  reportesOficiales = [
    'Rep.1 Inventario Ordenado por Código de Activo',
    'Rep.2 Inventario Ordenado por Grupo Contable',
    'Rep.3 Inventario Ordenado por Grupo y Auxiliar Contable',
    'Rep.4 Inventario Ordenado por Oficina',
    'Rep.5 Inventario Ordenado por Oficina y Responsable',
    'Rep.6 Resumen de Activos Fijos por Grupo',
    'Rep.7 Detalle de Responsables por Oficina',
    'Rep.8 Reporte de Transferencia de Activos',
    'Rep.9 Reporte Histórico de Activos Dados de Baja',
    'Rep.10 Inventario de Activos Fijos por Grupo Contable',
    'Rep.11 Reporte de Índices UFV',
    'Rep.12 Reporte Histórico de Activos Revaluados',
    'Rep.13 Asignación Individual de Bienes',
    'Rep.14 Reporte de Bajas por Error de Transcripción',
    'Rep.15 Resumen de Activos Fijos (Bajas e Incorporaciones)',
    'Rep.16 Acta de Devolución de Bienes',
    'Rep.17 Inventario Ordenado por Grupo Contable y Organismo'
  ];
  filtroReporte = {
    unidad: 'Consolidado',
    anioInicio: 2020,
    anioFin: 2026,
    destino: 'Pantalla',
    seleccionado: 'Rep.6 Resumen de Activos Fijos por Grupo'
  };
  reporteGenerado: ReporteGenerado | null = null;

  // 5. ADMINISTRADORES
  gestionActual = 2026;
  gestionesCerradas = [2024, 2025];
  usuarios = [
    { usuario: 'admin', nombre: 'Administrador General', tipo: 'Administrador' },
    { usuario: 'ope1', nombre: 'Operador de Activos', tipo: 'Operador' }
  ];
  nuevoUsuario = { usuario: '', nombre: '', password: '', tipo: 'Operador' };

  // 6. RESPALDOS BD
  backups: any[] = [];
  nuevoBackup = { nombre: '', descripcion: '' };

  // 7. ADMINISTRAR UNIDAD
  unidades = [
    { codigo: 'SIS', descripcion: 'CARRERA DE INGENIERIA DE SISTEMAS', ciudad: 'POTOSI', activa: true }
  ];
  nuevaUnidad = { codigo: '', descripcion: '', ciudad: 'POTOSI' };

  // 8. LOCALIZACIÓN BD
  directorioBD = 'C:\\vsiaf\\DBFS_RED\\';
  modoRed = true;

  ngOnInit(): void {
    this.cargarDatos();
    if (this.backups.length === 0) {
      this.backups = [
        {
          archivo: 'VSIAF2026.ZIP',
          fecha: '27/11/2026',
          hora: '21:15:00',
          usuario: 'admin',
          descripcion: 'Respaldo inicial gestión 2026',
          snapshot: this.crearSnapshotActual()
        }
      ];
    }
    this.route.data.subscribe((d) => {
      this.modulo = d['modulo'] || '';
      this.mensaje = '';
      this.reporteGenerado = null;
    });
  }

  private crearSnapshotActual(): any {
    return JSON.parse(
      JSON.stringify({
        activos: this.activos,
        gruposContables: this.gruposContables,
        oficinas: this.oficinas,
        gestionActual: this.gestionActual,
        gestionesCerradas: this.gestionesCerradas,
        usuarios: this.usuarios,
        unidades: this.unidades,
        directorioBD: this.directorioBD,
        modoRed: this.modoRed
      })
    );
  }

  private guardarDatos(): void {
    const data = {
      ...this.crearSnapshotActual(),
      backups: this.backups
    };
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
  }

  private cargarDatos(): void {
    const raw = localStorage.getItem(this.STORAGE_KEY);
    if (!raw) return;
    try {
      const data = JSON.parse(raw);
      if (data.activos) this.activos = data.activos;
      if (data.gruposContables) {
        this.gruposContables = data.gruposContables;
        this.grupoSeleccionado = this.gruposContables[1] || this.gruposContables[0];
      }
      if (data.oficinas) {
        this.oficinas = data.oficinas;
        this.oficinaActiva = this.oficinas[0];
      }
      if (data.gestionActual) this.gestionActual = data.gestionActual;
      if (data.gestionesCerradas) this.gestionesCerradas = data.gestionesCerradas;
      if (data.usuarios) this.usuarios = data.usuarios;
      if (data.backups) this.backups = data.backups;
      if (data.unidades) this.unidades = data.unidades;
      if (data.directorioBD) this.directorioBD = data.directorioBD;
      if (typeof data.modoRed === 'boolean') this.modoRed = data.modoRed;
    } catch {
      // Mantiene valores por defecto si el almacenamiento está dañado
    }
  }

  // --- MÉTODOS ACTIVOS FIJOS ---
  agregarActivo(): void {
    if (!this.nuevoActivo.codigo || !this.nuevoActivo.descripcion) {
      this.mensaje = 'Completa el Código y la Descripción del activo.';
      return;
    }
    this.activos.unshift({ ...this.nuevoActivo, estadoRegistro: 'ELABORADO' });
    this.nuevoActivo = { ...this.nuevoActivo, codigo: '', descripcion: '', costoInicial: 0 };
    this.guardarDatos();
    this.mensaje = 'Activo registrado y guardado en estado ELABORADO.';
  }

  aprobarActivo(a: any): void {
    a.estadoRegistro = 'APROBADO';
    this.guardarDatos();
    this.mensaje = `Activo ${a.codigo} APROBADO. Ahora es oficial y no puede eliminarse.`;
  }

  eliminarActivo(index: number): void {
    if (this.activos[index].estadoRegistro === 'APROBADO') {
      this.mensaje = 'No se puede eliminar un activo APROBADO (use Baja por Error de Transcripción).';
      return;
    }
    this.activos.splice(index, 1);
    this.guardarDatos();
    this.mensaje = 'Registro en estado ELABORADO eliminado.';
  }

  // --- MÉTODOS GRUPOS Y AUXILIARES ---
  agregarAuxiliar(): void {
    if (!this.nuevoAuxiliar.trim()) return;
    this.grupoSeleccionado.auxiliares.push(this.nuevoAuxiliar.trim().toUpperCase());
    this.nuevoAuxiliar = '';
    this.guardarDatos();
    this.mensaje = 'Auxiliar agregado y guardado.';
  }

  eliminarAuxiliar(idx: number): void {
    this.grupoSeleccionado.auxiliares.splice(idx, 1);
    this.guardarDatos();
    this.mensaje = 'Auxiliar eliminado.';
  }

  // --- MÉTODOS OFICINAS Y RESPONSABLES ---
  agregarOficina(): void {
    if (!this.nuevaOficina.nombre.trim()) return;
    const nueva = {
      codigo: this.oficinas.length + 1,
      nombre: this.nuevaOficina.nombre,
      observacion: this.nuevaOficina.observacion,
      estado: 'ACTIVO' as 'ACTIVO' | 'INACTIVO',
      responsables: []
    };
    this.oficinas.push(nueva);
    this.oficinaActiva = nueva;
    this.nuevaOficina = { nombre: '', observacion: '' };
    this.guardarDatos();
    this.mensaje = 'Oficina registrada y guardada en estado ACTIVO.';
  }

  agregarResponsable(): void {
    if (!this.nuevoResponsable.nombre || !this.nuevoResponsable.ci) {
      this.mensaje = 'Nombre y Carnet de Identidad son obligatorios.';
      return;
    }
    this.oficinaActiva.responsables.push({
      codigo: this.oficinaActiva.responsables.length + 1,
      ...this.nuevoResponsable,
      estado: 'ACTIVO'
    });
    this.nuevoResponsable = { nombre: '', cargo: '', ci: '', expedido: 'PT' };
    this.guardarDatos();
    this.mensaje = 'Responsable registrado y guardado.';
  }

  toggleEstado(item: { estado: 'ACTIVO' | 'INACTIVO' }): void {
    item.estado = item.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    this.guardarDatos();
  }

  // --- 4. MÉTODOS GENERAR REPORTES (FUNCIONAL) ---
  generarReporte(): void {
    const sel = this.filtroReporte.seleccionado;
    const fechaHoy = new Date().toLocaleDateString();

    // Rep.11 consulta en vivo al backend Spring Boot
    if (sel.startsWith('Rep.11')) {
      this.http.get<any[]>('https://vsiaf-backend-examenfinal.onrender.com/').subscribe({
        next: (datos) => {
          const filas = datos.map((u) => [u.id, u.fecha, u.indice]);
          this.finalizarReporte({
            titulo: sel,
            columnas: ['ID', 'FECHA', 'ÍNDICE UFV'],
            filas,
            fecha: fechaHoy,
            totalRegistros: filas.length
          });
        },
        error: () => {
          this.mensaje = 'No se pudo conectar con Spring Boot (localhost:8081/api/ufv) para el Rep.11.';
        }
      });
      return;
    }

    // Rep.7 Responsables por Oficina
    if (sel.startsWith('Rep.7')) {
      const filas: (string | number)[][] = [];
      this.oficinas.forEach((o) => {
        o.responsables.forEach((r) => {
          filas.push([o.nombre, r.nombre, r.cargo, `${r.ci} ${r.expedido}`, r.estado]);
        });
      });
      this.finalizarReporte({
        titulo: sel,
        columnas: ['OFICINA', 'RESPONSABLE', 'CARGO', 'C.I.', 'ESTADO'],
        filas,
        fecha: fechaHoy,
        totalRegistros: filas.length
      });
      return;
    }

    // Filtrar activos por rango de años
    const activosFiltrados = this.activos.filter((a) => {
      const anio = Number((a.fechaIncorp || '2026').slice(0, 4));
      return anio >= this.filtroReporte.anioInicio && anio <= this.filtroReporte.anioFin;
    });

    // Rep.6 o Rep.15 Resumen por Grupo Contable
    if (sel.startsWith('Rep.6') || sel.startsWith('Rep.15')) {
      const mapa = new Map<string, { cant: number; costo: number }>();
      activosFiltrados.forEach((a) => {
        const prev = mapa.get(a.grupo) || { cant: 0, costo: 0 };
        mapa.set(a.grupo, { cant: prev.cant + 1, costo: prev.costo + Number(a.costoInicial || 0) });
      });
      const filas: (string | number)[][] = [];
      let totalCant = 0;
      let totalCosto = 0;
      mapa.forEach((val, grupo) => {
        totalCant += val.cant;
        totalCosto += val.costo;
        filas.push([grupo, val.cant, val.costo.toFixed(2)]);
      });
      filas.push(['TOTALES', totalCant, totalCosto.toFixed(2)]);

      this.finalizarReporte({
        titulo: sel,
        columnas: ['GRUPO CONTABLE', 'CANTIDAD', 'COSTO TOTAL (Bs)'],
        filas,
        fecha: fechaHoy,
        totalRegistros: activosFiltrados.length
      });
      return;
    }

    // Resto de reportes de inventario (ordenados según selección)
    const ordenados = [...activosFiltrados].sort((a, b) => {
      if (sel.includes('Grupo')) return a.grupo.localeCompare(b.grupo);
      if (sel.includes('Oficina')) return a.oficina.localeCompare(b.oficina);
      return a.codigo.localeCompare(b.codigo);
    });

    const filas = ordenados.map((a) => [
      a.codigo,
      a.descripcion,
      a.grupo,
      a.oficina,
      a.responsable,
      a.fechaIncorp,
      Number(a.costoInicial).toFixed(2),
      a.estadoRegistro
    ]);

    this.finalizarReporte({
      titulo: sel,
      columnas: ['CÓDIGO', 'DESCRIPCIÓN', 'GRUPO', 'OFICINA', 'RESPONSABLE', 'INCORP.', 'COSTO (Bs)', 'INSTANCIA'],
      filas,
      fecha: fechaHoy,
      totalRegistros: filas.length
    });
  }

  private finalizarReporte(rep: ReporteGenerado): void {
    this.reporteGenerado = rep;

    if (this.filtroReporte.destino === 'Excel') {
      this.exportarReporteExcel(rep);
      this.mensaje = `Reporte "${rep.titulo}" descargado en formato Excel (.csv).`;
    } else if (this.filtroReporte.destino === 'Impresora (PDF)') {
      this.imprimirReportePdf(rep);
      this.mensaje = `Vista de impresión/PDF abierta para "${rep.titulo}".`;
    } else {
      this.mensaje = `Reporte "${rep.titulo}" generado en pantalla (${rep.totalRegistros} registros).`;
    }
  }

  exportarReporteExcel(rep: ReporteGenerado): void {
    const escapar = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lineas = [
      rep.columnas.map(escapar).join(';'),
      ...rep.filas.map((f) => f.map(escapar).join(';'))
    ];
    const blob = new Blob(['\uFEFF' + lineas.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${rep.titulo.slice(0, 25).replace(/[^a-zA-Z0-9]/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  imprimirReportePdf(rep: ReporteGenerado): void {
    const win = window.open('', '_blank', 'width=960,height=700');
    if (!win) {
      this.mensaje = 'Permite ventanas emergentes en tu navegador para imprimir en PDF.';
      return;
    }
    const headers = rep.columnas.map((c) => `<th>${c}</th>`).join('');
    const rows = rep.filas
      .map((f) => `<tr>${f.map((c) => `<td>${c}</td>`).join('')}</tr>`)
      .join('');

    win.document.write(`
      <html>
        <head>
          <title>${rep.titulo}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; color: #111; }
            h2 { margin: 0 0 4px 0; color: #143a6d; }
            .meta { font-size: 12px; color: #444; margin-bottom: 16px; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; }
            th, td { border: 1px solid #ccc; padding: 6px 8px; text-align: left; }
            th { background: #143a6d; color: #fff; }
          </style>
        </head>
        <body>
          <h2>vSIAF 2.0 — ${rep.titulo}</h2>
          <div class="meta">
            <strong>ENTIDAD:</strong> 143 - Universidad Autónoma Tomás Frías &nbsp;|&nbsp;
            <strong>UNIDAD:</strong> SIS - Ingeniería de Sistemas &nbsp;|&nbsp;
            <strong>FECHA:</strong> ${rep.fecha} &nbsp;|&nbsp;
            <strong>PERÍODO:</strong> ${this.filtroReporte.anioInicio} - ${this.filtroReporte.anioFin}
          </div>
          <table>
            <thead><tr>${headers}</tr></thead>
            <tbody>${rows || '<tr><td colspan="10">Sin registros en este período.</td></tr>'}</tbody>
          </table>
          <script>window.onload = () => { window.print(); };</script>
        </body>
      </html>
    `);
    win.document.close();
  }

  // --- MÉTODOS ADMINISTRADORES ---
  irAUfv(): void {
    this.router.navigateByUrl('/indices-ufv');
  }

  cerrarGestion(): void {
    const pendientes = this.activos.some((a) => a.estadoRegistro === 'ELABORADO');
    if (pendientes) {
      this.mensaje = 'No se puede cerrar la gestión: existen activos en estado ELABORADO.';
      return;
    }
    this.gestionesCerradas.push(this.gestionActual);
    this.gestionActual++;
    this.guardarDatos();
    this.mensaje = `Cierre de gestión concluido. Nueva gestión vigente: ${this.gestionActual}.`;
  }

  agregarUsuario(): void {
    if (!this.nuevoUsuario.usuario || !this.nuevoUsuario.nombre) return;
    this.usuarios.push({ usuario: this.nuevoUsuario.usuario, nombre: this.nuevoUsuario.nombre, tipo: this.nuevoUsuario.tipo });
    this.nuevoUsuario = { usuario: '', nombre: '', password: '', tipo: 'Operador' };
    this.guardarDatos();
    this.mensaje = 'Usuario creado y guardado en Seguridad.';
  }

  // --- 6. MÉTODOS RESPALDOS BD (FUNCIONAL) ---
  crearBackup(): void {
    if (!this.nuevoBackup.nombre.trim()) {
      this.mensaje = 'Ingresa un nombre para el archivo de respaldo.';
      return;
    }
    const nombreZip = this.nuevoBackup.nombre.trim().toUpperCase().replace('.ZIP', '') + '.ZIP';
    this.backups.unshift({
      archivo: nombreZip,
      fecha: new Date().toLocaleDateString(),
      hora: new Date().toLocaleTimeString(),
      usuario: 'admin',
      descripcion: this.nuevoBackup.descripcion.trim() || 'Respaldo manual',
      snapshot: this.crearSnapshotActual()
    });
    this.nuevoBackup = { nombre: '', descripcion: '' };
    this.guardarDatos();
    this.mensaje = `BACKUP: Respaldo ${nombreZip} creado con copia completa de los datos actuales.`;
  }

  restaurarBackup(b: any): void {
    if (!b.snapshot) {
      this.mensaje = 'Este respaldo no contiene datos restaurables.';
      return;
    }
    const snap = JSON.parse(JSON.stringify(b.snapshot));
    if (snap.activos) this.activos = snap.activos;
    if (snap.gruposContables) {
      this.gruposContables = snap.gruposContables;
      this.grupoSeleccionado = this.gruposContables[1] || this.gruposContables[0];
    }
    if (snap.oficinas) {
      this.oficinas = snap.oficinas;
      this.oficinaActiva = this.oficinas[0];
    }
    if (snap.gestionActual) this.gestionActual = snap.gestionActual;
    if (snap.gestionesCerradas) this.gestionesCerradas = snap.gestionesCerradas;
    if (snap.usuarios) this.usuarios = snap.usuarios;
    if (snap.unidades) this.unidades = snap.unidades;
    if (snap.directorioBD) this.directorioBD = snap.directorioBD;
    if (typeof snap.modoRed === 'boolean') this.modoRed = snap.modoRed;

    this.guardarDatos();
    this.mensaje = `Base de datos restaurada correctamente desde ${b.archivo}.`;
  }

  descargarBackup(b: any): void {
    const contenido = JSON.stringify(b, null, 2);
    const blob = new Blob([contenido], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = b.archivo.replace('.ZIP', '.vsiaf.json');
    a.click();
    URL.revokeObjectURL(url);
    this.mensaje = `Respaldo ${b.archivo} copiado (descargado) a tu equipo.`;
  }

  importarBackup(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed.snapshot) {
          this.mensaje = 'El archivo seleccionado no es un respaldo válido del vSIAF.';
          return;
        }
        this.backups.unshift({
          archivo: parsed.archivo || file.name.toUpperCase(),
          fecha: parsed.fecha || new Date().toLocaleDateString(),
          hora: parsed.hora || new Date().toLocaleTimeString(),
          usuario: parsed.usuario || 'admin',
          descripcion: parsed.descripcion || 'Importado desde equipo',
          snapshot: parsed.snapshot
        });
        this.guardarDatos();
        this.mensaje = `Archivo ${file.name} importado. Haz clic en "Restaurar" para cargar sus datos.`;
      } catch {
        this.mensaje = 'Error al leer el archivo de respaldo.';
      }
      input.value = '';
    };
    reader.readAsText(file);
  }

  eliminarBackup(idx: number): void {
    this.backups.splice(idx, 1);
    this.guardarDatos();
    this.mensaje = 'Archivo de respaldo eliminado.';
  }

  // --- MÉTODOS UNIDAD ADMINISTRATIVA ---
  agregarUnidad(): void {
    if (!this.nuevaUnidad.codigo || !this.nuevaUnidad.descripcion) return;
    this.unidades.push({ ...this.nuevaUnidad, activa: false });
    this.nuevaUnidad = { codigo: '', descripcion: '', ciudad: 'POTOSI' };
    this.guardarDatos();
    this.mensaje = 'Unidad Administrativa registrada y guardada.';
  }

  seleccionarUnidad(u: any): void {
    this.unidades.forEach((x) => (x.activa = false));
    u.activa = true;
    this.guardarDatos();
    this.mensaje = `Unidad activa seleccionada: ${u.codigo} - ${u.descripcion}.`;
  }

  // --- MÉTODOS LOCALIZACIÓN BD ---
  guardarLocalizacion(): void {
    this.guardarDatos();
    this.mensaje = `Directorio de BD guardado: ${this.directorioBD} (${this.modoRed ? 'Modo Multiusuario RED' : 'Modo Local'}).`;
  }
}