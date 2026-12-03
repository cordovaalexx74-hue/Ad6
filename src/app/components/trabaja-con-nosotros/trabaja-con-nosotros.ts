import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Auth } from '../../services/auth';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-trabaja-con-nosotros',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './trabaja-con-nosotros.html',
  styleUrl: './trabaja-con-nosotros.css',
})
export class TrabajaConNosotros {
  agenciaForm: FormGroup;
  mensajeError = signal<string>('');
  mensajeExito = signal<string>('');

  constructor(
    private fb: FormBuilder,
    private authService: Auth
  ) {
    this.agenciaForm = this.fb.group({
      nombreempresa: ['', Validators.required],
      representante: ['', Validators.required],
      ruc: ['', [Validators.required, Validators.minLength(13), Validators.maxLength(13)]],
      correo: ['', [Validators.required, Validators.email]]
    });
  }

  registrarAgencia() {
    this.mensajeError.set('');
    this.mensajeExito.set('');

    if (this.agenciaForm.invalid) {
      this.agenciaForm.markAllAsTouched();
      Swal.fire({
        icon: 'warning',
        title: 'Formulario incompleto',
        text: 'Por favor, completa todos los campos correctamente.',
        confirmButtonText: 'Entendido',
        confirmButtonColor: '#f0ad4e'
      });
      return;
    }

    this.authService.registrarAgencia(this.agenciaForm.value).subscribe({
      next: (res: any) => {
        const mensaje = res.mensaje || '¡Solicitud enviada! Un administrador la revisará.';
        this.mensajeExito.set(mensaje);
        Swal.fire({
          icon: 'success',
          title: '¡Solicitud enviada!',
          text: mensaje,
          confirmButtonText: 'Aceptar',
          confirmButtonColor: '#28a745'
        });
        this.agenciaForm.reset();
      },
      error: (err) => {
        console.error(err);
        const errorMsg = err.error?.mensaje || 'Error al enviar la solicitud. Intente nuevamente.';
        this.mensajeError.set(errorMsg);
        Swal.fire({
          icon: 'error',
          title: 'Error de envío',
          text: errorMsg,
          confirmButtonText: 'Cerrar',
          confirmButtonColor: '#d33'
        });
      },
    });
  }
}
