import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UfvService, IndiceUfv } from '../../services/ufv'; // Si tu archivo se llama ufv.ts, cámbialo a '../../services/ufv'

@Component({
  selector: 'app-indices-ufv',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './indices-ufv.html', // Si tu archivo se llama indices-ufv.html, cámbialo aquí
  styleUrls: ['./indices-ufv.scss']   // Si tu archivo se llama indices-ufv.css, cámbialo aquí
})
export class IndicesUfvComponent implements OnInit {
  listaUfv: IndiceUfv[] = [];
  fechaBusqueda: string = '';
  mensaje: string = '';

  ufvForm: IndiceUfv = { fecha: '', indice: 0 };
  editandoId: number | null = null;

  constructor(private ufvService: UfvService) {}

  ngOnInit(): void {
    this.verTodo();
  }

  verTodo(): void {
    this.mensaje = '';
    this.fechaBusqueda = '';
    this.ufvService.listarTodos().subscribe({
      next: (datos) => (this.listaUfv = datos),
      error: () => (this.mensaje = 'Error al conectar con el servidor.')
    });
  }

  buscar(): void {
    if (!this.fechaBusqueda) return;
    this.mensaje = '';
    this.ufvService.buscarPorFecha(this.fechaBusqueda).subscribe({
      next: (dato) => (this.listaUfv = [dato]),
      error: () => {
        this.listaUfv = [];
        this.mensaje = 'No se encontró índice UFV para esa fecha.';
      }
    });
  }

  guardar(): void {
    if (!this.ufvForm.fecha || this.ufvForm.indice <= 0) {
      this.mensaje = 'Completa la fecha y un índice válido.';
      return;
    }

    if (this.editandoId !== null) {
      this.ufvService.actualizar(this.editandoId, this.ufvForm).subscribe({
        next: () => {
          this.cancelarEdicion();
          this.verTodo();
        },
        error: () => (this.mensaje = 'Error al actualizar el registro.')
      });
    } else {
      this.ufvService.crear(this.ufvForm).subscribe({
        next: () => {
          this.ufvForm = { fecha: '', indice: 0 };
          this.verTodo();
        },
        error: () => (this.mensaje = 'Error al guardar (verifica que la fecha no esté duplicada).')
      });
    }
  }

  editar(item: IndiceUfv): void {
    this.editandoId = item.id ?? null;
    this.ufvForm = { fecha: item.fecha, indice: item.indice };
  }

  cancelarEdicion(): void {
    this.editandoId = null;
    this.ufvForm = { fecha: '', indice: 0 };
  }

  eliminar(id?: number): void {
    if (!id) return;
    if (confirm('¿Seguro que deseas eliminar este índice UFV?')) {
      this.ufvService.eliminar(id).subscribe({
        next: () => this.verTodo(),
        error: () => (this.mensaje = 'Error al eliminar el registro.')
      });
    }
  }
}