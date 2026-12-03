import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Auth } from '../../services/auth';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './perfil.html',
  styleUrl: './perfil.css',
})
export class Perfil implements OnInit {
  usuario = signal<any>(null);
  usuarioEdit: any = {};
  nuevaContrasena: string = '';
  rol = signal<string>('invitado');
  editando = signal<boolean>(false);

  constructor(private authService: Auth, private router: Router) {}

  ngOnInit(): void {
    this.rol.set(this.authService.obtenerRolActual());
    const usuarioStorage = localStorage.getItem('usuario');
    if (usuarioStorage) {
      const parsedUser = JSON.parse(usuarioStorage);
      this.usuario.set(parsedUser);
      this.usuarioEdit = { ...parsedUser };
    } else {
      this.router.navigate(['/home']);
    }
  }

  activarEdicion(): void {
    this.editando.set(true);
    this.usuarioEdit = { ...this.usuario() };
    this.nuevaContrasena = '';
  }

  cancelarEdicion(): void {
    this.editando.set(false);
    this.nuevaContrasena = '';
  }

  guardarCambios(): void {
    const currentUsuario = this.usuario();
    const idcliente = this.usuarioEdit.idcliente || currentUsuario?.idcliente || this.authService.getClienteId();

    if (!idcliente) {
      Swal.fire({
        icon: 'warning',
        title: 'Sesión no válida',
        text: 'No se pudo identificar el ID del usuario en la sesión actual.',
        confirmButtonText: 'Entendido',
        confirmButtonColor: '#f0ad4e',
      });
      return;
    }

    const { contrasena: _omitida, ...datosSinContrasena } = this.usuarioEdit;

    const datosAEnviar: any = {
      ...datosSinContrasena,
      idcliente: idcliente,
    };

    if (this.nuevaContrasena.trim() !== '') {
      datosAEnviar.contrasena = this.nuevaContrasena;
    }

    this.authService.actualizarPerfil(datosAEnviar).subscribe({
      next: (res: any) => {
        if (res.ok) {
          const updatedUser = { ...currentUsuario, ...res.usuario };
          this.usuario.set(updatedUser);
          localStorage.setItem('usuario', JSON.stringify(updatedUser));
          this.editando.set(false);
          this.nuevaContrasena = '';
          Swal.fire({
            icon: 'success',
            title: '¡Actualizado!',
            text: '¡Perfil actualizado con éxito en PostgreSQL!',
            confirmButtonText: 'Aceptar',
            confirmButtonColor: '#28a745',
          });
        }
      },
      error: (err: any) => {
        console.error('Error al actualizar perfil:', err);
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: err.error?.mensaje || 'Error al guardar los cambios en la base de datos.',
          confirmButtonColor: '#d33',
        });
      },
    });
  }

  cerrarSesion(): void {
    this.authService.logout();
    this.router.navigate(['/home']);
  }
}
