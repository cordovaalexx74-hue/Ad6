import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-super-admin-solicitudes',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './super-admin-solicitudes.html',
  styleUrl: './super-admin-solicitudes.css',
})
export class SuperAdminSolicitudes implements OnInit {
  solicitudes: any[] = [];
  cargando: boolean = true;
  errorMensaje: string = '';

  private apiUrl = 'http://localhost:3000/api/superadmin';

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.obtenerSolicitudes();
  }

  obtenerSolicitudes(): void {
    this.cargando = true;
    this.http.get<any>(`${this.apiUrl}/solicitudes`).subscribe({
      next: (data) => {
        this.solicitudes = Array.isArray(data) ? data : data.solicitudes || [];
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al cargar solicitudes:', err);
        this.errorMensaje = 'No se pudieron cargar las solicitudes.';
        this.cargando = false;
        this.cdr.detectChanges();
      },
    });
  }

  rechazarSolicitud(id: number): void {
    Swal.fire({
      title: '¿Estás seguro?',
      text: '¿Estás seguro de rechazar esta solicitud? Se eliminará del sistema.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Sí, rechazar',
      cancelButtonText: 'Cancelar',
    }).then((result) => {
      if (result.isConfirmed) {
        this.http.delete(`${this.apiUrl}/solicitudes/rechazar/${id}`).subscribe({
          next: (res: any) => {
            Swal.fire({
              icon: 'success',
              title: 'Rechazada',
              text: 'Solicitud rechazada con éxito',
              timer: 1500,
              showConfirmButton: false,
            });
            this.obtenerSolicitudes();
          },
          error: (err) => {
            console.error('Error al rechazar:', err);
            Swal.fire({
              icon: 'error',
              title: 'Error',
              text: 'Hubo un error al rechazar la solicitud',
              confirmButtonColor: '#d33',
            });
          },
        });
      }
    });
  }

  aceptarSolicitud(id: number): void {
    Swal.fire({
      title: '¿Estás seguro?',
      text: '¿Estás seguro de aceptar esta solicitud?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#28a745',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Sí, aceptar',
      cancelButtonText: 'Cancelar',
    }).then((result) => {
      if (result.isConfirmed) {
        this.http.put(`${this.apiUrl}/solicitudes/aprobar/${id}`, {}).subscribe({
          next: (res: any) => {
            Swal.fire({
              icon: 'success',
              title: 'Aceptada',
              text: 'Solicitud aceptada con éxito',
              timer: 1500,
              showConfirmButton: false,
            });
            this.obtenerSolicitudes();
          },
          error: (err) => {
            console.error('Error al aceptar:', err);
            Swal.fire({
              icon: 'error',
              title: 'Error',
              text: 'Hubo un error al aceptar la solicitud',
              confirmButtonColor: '#d33',
            });
          },
        });
      }
    });
  }
}
