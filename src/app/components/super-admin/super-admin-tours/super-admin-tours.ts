import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-super-admin-tours',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './super-admin-tours.html',
  styleUrl: './super-admin-tours.css',
})
export class SuperAdminTours implements OnInit {
  apelaciones: any[] = [];
  cargando: boolean = true;
  errorMensaje: string = '';

  private apiUrl = 'http://localhost:3000/api/superadmin';

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.obtenerApelaciones();
  }

  obtenerApelaciones(): void {
    this.cargando = true;
    this.errorMensaje = '';
    this.http.get<any>(`${this.apiUrl}/tours/apelaciones`).subscribe({
      next: (data) => {
        this.apelaciones = Array.isArray(data) ? data : data.apelaciones || [];
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al cargar apelaciones:', err);
        this.errorMensaje = 'No se pudieron cargar las apelaciones.';
        this.cargando = false;
        this.cdr.detectChanges();
      },
    });
  }

  habilitarTour(idtour: number): void {
    Swal.fire({
      title: '¿Habilitar este tour?',
      text: 'El tour volverá a estar disponible para nuevas compras y desaparecerá de esta lista.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#28a745',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Sí, habilitar',
      cancelButtonText: 'Cancelar',
    }).then((result) => {
      if (result.isConfirmed) {
        this.http.put(`${this.apiUrl}/tours/${idtour}/habilitar`, {}).subscribe({
          next: () => {
            Swal.fire({
              icon: 'success',
              title: 'Tour habilitado',
              timer: 1500,
              showConfirmButton: false,
            });
            this.obtenerApelaciones();
          },
          error: (err) => {
            console.error('Error al habilitar:', err);
            Swal.fire({
              icon: 'error',
              title: 'Error',
              text: err.error?.mensaje || 'No se pudo habilitar el tour.',
              confirmButtonColor: '#d33',
            });
          },
        });
      }
    });
  }
}
