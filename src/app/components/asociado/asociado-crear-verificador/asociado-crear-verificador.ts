import { Component, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Asociado } from '../../../services/asociado';
import { CommonModule } from '@angular/common';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-asociado-crear-verificador',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './asociado-crear-verificador.html',
  styleUrl: './asociado-crear-verificador.css',
})
export class AsociadoCrearVerificador implements OnInit {
  verificadorForm: FormGroup;
  verificadores = signal<any[]>([]);
  cargandoLista = signal(true);

  constructor(
    private fb: FormBuilder,
    private asociadoService: Asociado,
  ) {
    this.verificadorForm = this.fb.group({
      nombre: ['', Validators.required],
      correo: ['', [Validators.required, Validators.email]],
      contraseña: ['', Validators.required],
    });
  }

  ngOnInit(): void {
    this.cargarVerificadores();
  }

  cargarVerificadores(): void {
    this.cargandoLista.set(true);
    this.asociadoService.listarVerificadores().subscribe({
      next: (data) => {
        this.verificadores.set(data || []);
        this.cargandoLista.set(false);
      },
      error: (err) => {
        console.error('Error al cargar verificadores:', err);
        this.cargandoLista.set(false);
      },
    });
  }

  registrarVerificador() {
    if (this.verificadorForm.invalid) {
      Swal.fire({
        icon: 'warning',
        title: 'Campos incompletos',
        text: 'Completa los campos correctamente.',
        confirmButtonText: 'Entendido',
        confirmButtonColor: '#f0ad4e'
      });
      return;
    }

    this.asociadoService.crearVerificador(this.verificadorForm.value).subscribe({
      next: (res) => {
        Swal.fire({
          icon: 'success',
          title: '¡Éxito!',
          text: '¡Verificador creado y vinculado exitosamente!',
          confirmButtonText: 'Aceptar',
          confirmButtonColor: '#28a745'
        });
        this.verificadorForm.reset();
        this.cargarVerificadores();
      },
      error: (err) => {
        console.error('Error al crear verificador:', err);
        Swal.fire({
          icon: 'error',
          title: 'Error de registro',
          text: 'Error al registrar el verificador.',
          confirmButtonText: 'Cerrar',
          confirmButtonColor: '#d33'
        });
      },
    });
  }
}
