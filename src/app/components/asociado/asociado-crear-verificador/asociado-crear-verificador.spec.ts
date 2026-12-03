import { Component, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Asociado } from '../../../services/asociado';
import { CommonModule } from '@angular/common';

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
      alert('Completa los campos correctamente.');
      return;
    }

    this.asociadoService.crearVerificador(this.verificadorForm.value).subscribe({
      next: (res) => {
        alert('¡Verificador creado y vinculado exitosamente!');
        this.verificadorForm.reset();
        this.cargarVerificadores();
      },
      error: (err) => {
        console.error('Error al crear verificador:', err);
        alert('Error al registrar el verificador.');
      },
    });
  }
}
