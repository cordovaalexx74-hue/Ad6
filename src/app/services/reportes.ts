import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
@Injectable({
  providedIn: 'root',
})
export class Reportes {
  private apiUrl = 'http://localhost:3000/api/superadmin/reportes';
  private datosCache: any = null;

  constructor(private http: HttpClient) {}

  obtenerReportes(forzarRefresh: boolean = false): Observable<any> {
    if (this.datosCache && !forzarRefresh) {
      return new Observable((observer) => {
        observer.next(this.datosCache);
        observer.complete();
      });
    }

    return this.http.get(this.apiUrl).pipe(tap((data) => (this.datosCache = data)));
  }
}
