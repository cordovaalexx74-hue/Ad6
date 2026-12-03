import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class Auth {
  private URL_API = 'http://localhost:3000/api';
  private rolSubject = new BehaviorSubject<string>(localStorage.getItem('rol') || 'invitado');
  public rol$ = this.rolSubject.asObservable();

  constructor(private http: HttpClient) {}

  registrarCliente(cliente: any): Observable<any> {
    return this.http.post(`${this.URL_API}/registro-cliente`, cliente);
  }

  login(credenciales: { correo: string; contrasena: string }): Observable<any> {
    return this.http.post<any>(`${this.URL_API}/login`, credenciales).pipe(
      tap((res) => {
        if (res.ok) {
          localStorage.setItem('rol', res.rol);
          localStorage.setItem('usuario', JSON.stringify(res.usuario));
          localStorage.setItem('token', res.token);
          this.rolSubject.next(res.rol);
        }
      })
    );
  }

  getClienteId(): number | null {
    const usuarioStr = localStorage.getItem('usuario');
    if (!usuarioStr) return null;
    try {
      const usuario = JSON.parse(usuarioStr);
      return usuario.idcliente || usuario.id || usuario.userid || null;
    } catch (e) {
      return null;
    }
  }

  registrarAgencia(datos: any) {
    return this.http.post(`${this.URL_API}/registro-agencia`, datos);
  }

  actualizarPerfil(usuarioData: any): Observable<any> {
    const idcliente = usuarioData.idcliente || usuarioData.id || this.getClienteId();
    return this.http.put(`${this.URL_API}/cliente/${idcliente}`, usuarioData);
  }

  obtenerRolActual(): string {
    return this.rolSubject.value;
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  isLogged(): boolean {
    return !!this.getToken();
  }

  hasRole(...roles: string[]): boolean {
    return roles.includes(this.obtenerRolActual());
  }

  logout(): void {
    localStorage.removeItem('rol');
    localStorage.removeItem('usuario');
    localStorage.removeItem('token');
    localStorage.removeItem('idasociado');
    this.rolSubject.next('invitado');
  }
}
