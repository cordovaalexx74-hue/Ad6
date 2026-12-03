import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Auth } from '../../services/auth';
import { Subscription } from 'rxjs';
import Swal from 'sweetalert2';

declare var bootstrap: any;

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, ReactiveFormsModule],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar implements OnInit, OnDestroy {
  loginForm: FormGroup;
  mensajeError = signal<string>('');
  rolUsuario = signal<string>('invitado');
  private authSub!: Subscription;

  constructor(
    private fb: FormBuilder,
    private authService: Auth,
    private router: Router
  ) {
    this.loginForm = this.fb.group({
      correo: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]],
    });
  }

  ngOnInit(): void {
    this.authSub = this.authService.rol$.subscribe((rol) => {
      this.rolUsuario.set(rol || localStorage.getItem('rol') || 'invitado');
    });
  }

  ngOnDestroy(): void {
    if (this.authSub) {
      this.authSub.unsubscribe();
    }
  }

  onLogin(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.mensajeError.set('');

    const credenciales = {
      correo: this.loginForm.value.correo,
      contrasena: this.loginForm.value.password,
    };

    this.authService.login(credenciales).subscribe({
      next: (res) => {
        if (res.ok) {
          if (res.idasociado !== undefined && res.idasociado !== null) {
            localStorage.setItem('idasociado', res.idasociado);
          } else {
            localStorage.removeItem('idasociado');
          }

          this.loginForm.reset();
          const modalElement = document.getElementById('loginModal');
          if (modalElement) {
            const modalInstance =
              bootstrap.Modal.getInstance(modalElement) || new bootstrap.Modal(modalElement);
            modalInstance.hide();
          }
          this.redireccionarSegunRol(res.rol);
        }
      },
      error: (err) => {
        console.error('Error detallado:', err);
        const errorMsg = err.error?.mensaje || 'Credenciales incorrectas.';
        this.mensajeError.set(errorMsg);
        Swal.fire({
          icon: 'error',
          title: 'Acceso denegado',
          text: errorMsg,
          confirmButtonColor: '#d33',
        });
      },
    });
  }

  private redireccionarSegunRol(rol: string): void {
    switch (rol) {
      case 'superadmin':
        this.router.navigate(['/superadmin/solicitudes']);
        break;
      case 'verificador':
        this.router.navigate(['/test-verificador']);
        break;
      case 'asociado':
        this.router.navigate(['/asociado/dashboard']);
        break;
      default:
        this.router.navigate(['/home']);
        break;
    }
  }

  cerrarSesion(): void {
    Swal.fire({
      title: '¿Estás seguro?',
      text: '¿Deseas cerrar sesión y salir del sistema?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Sí, salir',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.authService.logout();
        this.router.navigate(['/home']);
      }
    });
  }
}
