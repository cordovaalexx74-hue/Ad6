import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-super-admin-usuarios',
  imports: [CommonModule],
  templateUrl: './super-admin-usuarios.html',
  styleUrl: './super-admin-usuarios.css',
})
export class SuperAdminUsuarios implements OnInit {
  usuarios: any[] = [];
  cargando: boolean = true;
  errorMensaje: string = '';

  private apiUrl = 'http://localhost:3000/api/superadmin'; // Ajusta según tu ruta base

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.obtenerUsuarios();
  }

  obtenerUsuarios(): void {
    this.cargando = true;
    this.http.get<any[]>(`${this.apiUrl}/usuarios`).subscribe({
      next: (data) => {
        this.usuarios = Array.isArray(data) ? data : [];
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al cargar usuarios:', err);
        this.errorMensaje = 'No se pudieron cargar los usuarios.';
        this.cargando = false;
        this.cdr.detectChanges();
      }
    });
  }

  eliminarUsuario(idusuario: number): void {
    Swal.fire({
      title: '¿Estás seguro?',
      text: '¿Estás seguro de eliminar este usuario del sistema?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    }).then((result) => {
      if (result.isConfirmed) {
        this.http.delete(`${this.apiUrl}/usuarios/${idusuario}`).subscribe({
          next: () => {
            Swal.fire({
              icon: 'success',
              title: 'Eliminado',
              text: 'Usuario eliminado con éxito',
              timer: 1500,
              showConfirmButton: false,
            });
            this.obtenerUsuarios();
          },
          error: (err) => {
            console.error('Error al eliminar usuario:', err);
            Swal.fire({
              icon: 'error',
              title: 'Error',
              text: 'Hubo un error al intentar eliminar el usuario',
              confirmButtonColor: '#d33',
            });
          }
        });
      }
    });
  }
}
