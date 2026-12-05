import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-indices-ufv',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './indices-ufv.html',
  styleUrl: './indices-ufv.scss'
})
export class IndicesUfv {
  private http = inject(HttpClient);
  private router = inject(Router);

  dia = 0;
  mes = 0;
  anio = 0;
  indiceEncontrado = 0;
  mostrarTabla = false;
  mensaje = '';

  listaUfv: { id: number; fecha: string; valor: number }[] = [
    { id: 1, fecha: '2026-12-03', valor: 2.35998 },
    { id: 2, fecha: '2026-12-04', valor: 2.36015 }
  ];

  buscarUfv(): void {
    this.mensaje = '';
    if (!this.dia || !this.mes || !this.anio) {
      this.indiceEncontrado = 0;
      this.mensaje = 'Ingrese DIA, MES y AÑO para buscar.';
      return;
    }
    const fechaBuscada = `${this.anio}-${String(this.mes).padStart(2, '0')}-${String(this.dia).padStart(2, '0')}`;
    const encontrado = this.listaUfv.find((u) => u.fecha === fechaBuscada);
    if (encontrado) {
      this.indiceEncontrado = encontrado.valor;
    } else {
      this.indiceEncontrado = 0;
      this.mensaje = `No se encontró UFV para la fecha ${fechaBuscada}.`;
    }
  }

  verTodo(): void {
    this.mostrarTabla = !this.mostrarTabla;
    this.mensaje = '';
  }

  seleccionarUfv(item: { id: number; fecha: string; valor: number }): void {
    const [a, m, d] = item.fecha.split('-');
    this.anio = Number(a);
    this.mes = Number(m);
    this.dia = Number(d);
    this.indiceEncontrado = item.valor;
  }

  imprimirUfv(): void {
    window.print();
  }

  salir(): void {
    this.router.navigateByUrl('/administradores');
  }
  validarUfv(fecha: string, valor: number): string | null {
    if (!fecha) return 'La fecha es obligatoria.';
    if (this.listaUfv.some((u) => u.fecha === fecha)) {
      return `Error de duplicidad (409): Ya existe un índice UFV registrado para la fecha ${fecha}.`;
    }
    const regex5Dec = /^\d+(\.\d{1,5})?$/;
    if (!valor || valor <= 0 || !regex5Dec.test(String(valor))) {
      return 'El índice UFV debe ser un número positivo con un máximo de 5 decimales (ej: 2.35998).';
    }
    return null;
  }
  guardarNuevaUfv(fecha: string, valorTexto: string | number): void {
    const fechaLimpia = String(fecha || '').trim();
    const valorStr = String(valorTexto ?? '').trim().replace(',', '.');

    if (!fechaLimpia) {
      alert('La fecha del índice UFV es obligatoria.');
      return;
    }

    // 1. Evitar duplicidad local (previene Error 409)
    const yaExiste = this.listaUfv.some((u: any) => u.fecha === fechaLimpia);
    if (yaExiste) {
      alert(`Error de duplicidad (409): Ya existe un índice UFV registrado para la fecha ${fechaLimpia}.`);
      return;
    }

    // 2. Validar máximo 5 decimales exactos (ej: 2.35998)
    const regex5Decimales = /^\d+(\.\d{1,5})?$/;
    const valorNum = Number(valorStr);
    if (!regex5Decimales.test(valorStr) || isNaN(valorNum) || valorNum <= 0) {
      alert('El índice UFV debe ser un número positivo con un máximo de 5 decimales (ej: 2.35998).');
      return;
    }

    // 3. Envío seguro al backend (maneja 409 si otro usuario lo creó)
    this.http.post<any>('https://vsiaf-backend-examenfinal.onrender.com/api/ufv', {
      fecha: fechaLimpia,
      indice: valorNum
    }).subscribe({
      next: (creado) => {
        this.listaUfv.unshift(creado);
        this.mensaje = `Índice UFV ${valorNum.toFixed(5)} registrado para el ${fechaLimpia}.`;
      },
      error: (err) => {
        if (err?.status === 409) {
          alert(`ERROR 409: La fecha ${fechaLimpia} ya está registrada en el servidor.`);
        } else {
          alert('No se pudo guardar el índice UFV. Verifique los datos e intente nuevamente.');
        }
      }
    });
  }
}

