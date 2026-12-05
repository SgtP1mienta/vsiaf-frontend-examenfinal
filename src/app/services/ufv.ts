import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

// Esta es la estructura exacta de tu entidad IndiceUfv en Java
export interface IndiceUfv {
  id?: number;
  fecha: string;
  indice: number;
}

@Injectable({
  providedIn: 'root'
})
export class UfvService {
  // AQUÍ VA LA DIRECCIÓN DE TU BACKEND (SPRING BOOT)
  //private apiUrl = 'http://localhost:8081/api/ufv';
  private apiUrl = 'https://vsiaf-backend-examenfinal.onrender.com/';

  constructor(private http: HttpClient) {}

  // Trae todos los registros (GET)
  listarTodos(): Observable<IndiceUfv[]> {
    return this.http.get<IndiceUfv[]>(this.apiUrl);
  }

  // Busca por fecha (GET)
  buscarPorFecha(fecha: string): Observable<IndiceUfv> {
    return this.http.get<IndiceUfv>(`${this.apiUrl}/buscar?fecha=${fecha}`);
  }

  // Guarda uno nuevo (POST)
  crear(ufv: IndiceUfv): Observable<IndiceUfv> {
    return this.http.post<IndiceUfv>(this.apiUrl, ufv);
  }

  // Actualiza uno existente (PUT)
  actualizar(id: number, ufv: IndiceUfv): Observable<IndiceUfv> {
    return this.http.put<IndiceUfv>(`${this.apiUrl}/${id}`, ufv);
  }

  // Elimina un registro (DELETE)
  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}