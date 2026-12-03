import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root',
})
export class TourService {
  private apiUrl = 'http://localhost:3000/api/tours';
  private apiDestinosUrl = 'http://localhost:3000/api/destinos';

  constructor(private http: HttpClient) {}

  getTours(): Observable<TourData[]> {
    return this.http.get<any[]>(this.apiUrl).pipe(
      map((data: any) => {
        const tours = Array.isArray(data) ? data : data.tours || data.data || [];
        return tours.map((tour: any) => {
          if (tour.imagenes && tour.imagenes.length > 0) {
            tour.imagenes = tour.imagenes.map((img: any) => {
              let ruta = img.ruta_imagen;
              if (ruta) {
                if (!ruta.startsWith('http')) {
                  let limpia = ruta.replace(/\\/g, '/').replace(/^\/+/, '');
                  if (!limpia.startsWith('uploads/')) {
                    limpia = `uploads/${limpia}`;
                  }
                  img.ruta_imagen = `http://localhost:3000/${limpia}`;
                }
              } else {
                img.ruta_imagen = 'https://via.placeholder.com/600x350';
              }
              return img;
            });
          }
          return tour;
        });
      }),
    );
  }

  getTourId(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`).pipe(
      map((tour: any) => {
        if (tour && tour.imagenes && tour.imagenes.length > 0) {
          tour.imagenes = tour.imagenes.map((img: any) => {
            let ruta = img.ruta_imagen;
            if (ruta && !ruta.startsWith('http')) {
              let limpia = ruta.replace(/\\/g, '/').replace(/^\/+/, '');
              if (!limpia.startsWith('uploads/')) {
                limpia = `uploads/${limpia}`;
              }
              img.ruta_imagen = `http://localhost:3000/${limpia}`;
            }
            return img;
          });
        }
        return tour;
      }),
    );
  }
  getToursSuperadmin(): Observable<TourData[]> {
    return this.http.get<any[]>('http://localhost:3000/api/superadmin/tours').pipe(
      map((data: any) => {
        const tours = Array.isArray(data) ? data : data.tours || data.data || [];
        return tours.map((tour: any) => {
          if (tour.imagenes && tour.imagenes.length > 0) {
            tour.imagenes = tour.imagenes.map((img: any) => {
              let ruta = img.ruta_imagen;
              if (ruta) {
                if (!ruta.startsWith('http')) {
                  let limpia = ruta.replace(/\\/g, '/').replace(/^\/+/, '');
                  if (!limpia.startsWith('uploads/')) {
                    limpia = `uploads/${limpia}`;
                  }
                  img.ruta_imagen = `http://localhost:3000/${limpia}`;
                }
              } else {
                img.ruta_imagen = 'https://via.placeholder.com/600x350';
              }
              return img;
            });
          }
          return tour;
        });
      }),
    );
  }
  getDestinos(): Observable<DestinoData[]> {
    return this.http.get<DestinoData[]>(this.apiDestinosUrl);
  }
}

export interface ImagenTour {
  idimagen: number;
  idtour: number;
  ruta_imagen: string;
  es_principal: boolean;
}

export interface OpinionTour {
  idopinion: number;
  idreserva: number;
  calificacion: number;
  comentario: string;
  fecha_comentario: string;
  nombre_usuario: string;
}

export interface DestinoData {
  iddestino: number;
  provincia: string;
  ciudad: string;
  descripcion: string;
  clima: string;
}

export interface TourData {
  idtour: number;
  idasociado: number;
  idclasificacion: number;
  iddestino: number;
  nombre: string;
  descripcion: string;
  cupos_totales: number;
  cupos_disponibles: number;
  precio: number;
  fecha_inicio: string;
  fecha_retorno: string;
  ubicacion_maps: string;
  estado: string;
  destino_ciudad?: string;
  destino_provincia?: string;
  imagenes: ImagenTour[];
  opiniones: OpinionTour[];
}
