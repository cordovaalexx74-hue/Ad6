import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { DestinoData } from './tour-service';

@Injectable({
  providedIn: 'root',
})
export class Asociado {
  private apiUrl = 'http://localhost:3000/api';

  constructor(private http: HttpClient) {}

  getDestinos(): Observable<DestinoData[]> {
    return this.http
      .get<any>(`${this.apiUrl}/destinos`)
      .pipe(map((response: any) => response.destinos));
  }

  private obtenerIdUsuario(): number | null {
    const usuario = localStorage.getItem('usuario');
    if (!usuario) return null;

    const parsed = JSON.parse(usuario);
    return parsed.idusuario || parsed.id || null;
  }

  crearTour(tourData: any): Observable<any> {
    const idusuario = this.obtenerIdUsuario();
    return this.http.post(`${this.apiUrl}/asociado/${idusuario}/tours`, tourData);
  }

  crearVerificador(verificadorData: any): Observable<any> {
    const idusuario = this.obtenerIdUsuario();
    return this.http.post(`${this.apiUrl}/asociado/${idusuario}/verificadores`, verificadorData);
  }

  crearTourConImagenes(tourData: any, imagenes: File[]): Observable<any> {
    const idusuario = this.obtenerIdUsuario();
    const formData = new FormData();
    Object.keys(tourData).forEach((key) => {
      formData.append(key, tourData[key]);
    });
    imagenes.forEach((imagen) => {
      formData.append('imagenes', imagen);
    });

    return this.http.post(`${this.apiUrl}/asociado/${idusuario}/tours`, formData);
  }

  eliminarImagenTour(idtour: number | string, idimagen: number): Observable<any> {
    const idusuario = this.obtenerIdUsuario();
    return this.http.delete(
      `${this.apiUrl}/asociado/${idusuario}/tours/${idtour}/imagenes/${idimagen}`,
    );
  }

  obtenerTourPorId(idtour: number | string): Observable<any> {
    const idusuario = this.obtenerIdUsuario();
    return this.http.get<any>(`${this.apiUrl}/asociado/${idusuario}/tours/${idtour}`);
  }

  listarVerificadores(): Observable<any[]> {
    const idusuario = this.obtenerIdUsuario();
    return this.http.get<any[]>(`${this.apiUrl}/asociado/${idusuario}/verificadores`);
  }

  actualizarTourConImagenes(
    idtour: number | string,
    tourData: any,
    imagenes: File[],
  ): Observable<any> {
    const idusuario = this.obtenerIdUsuario();
    const formData = new FormData();
    Object.keys(tourData).forEach((key) => {
      formData.append(key, tourData[key]);
    });
    imagenes.forEach((imagen) => {
      formData.append('imagenes', imagen);
    });

    return this.http.put(`${this.apiUrl}/asociado/${idusuario}/tours/${idtour}`, formData);
  }
}
