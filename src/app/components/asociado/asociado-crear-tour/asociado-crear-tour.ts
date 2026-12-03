import { Component, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Asociado } from '../../../services/asociado';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-asociado-crear-tour',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './asociado-crear-tour.html',
  styleUrl: './asociado-crear-tour.css',
})
export class AsociadoCrearTour implements OnInit {
  tourForm: FormGroup;
  destinosList = signal<any[]>([]);
  archivosSeleccionados = signal<File[]>([]);

  constructor(
    private fb: FormBuilder,
    private asociadoService: Asociado,
    private router: Router,
  ) {
    this.tourForm = this.fb.group({
      iddestino: [null, Validators.required],
      nombre: ['', Validators.required],
      descripcion: ['', Validators.required],
      cupos_totales: [0, Validators.required],
      precio: [0, Validators.required],
      fecha_inicio: ['', Validators.required],
      fecha_retorno: ['', Validators.required],
      ubicacion_maps: ['', Validators.required],
    });
  }

  ngOnInit(): void {
    this.asociadoService.getDestinos().subscribe({
      next: (data) => {
        this.destinosList.set(data);
      },
      error: (err) => {
        console.error('Error al cargar los destinos:', err);
      },
    });
  }

  onFileSelected(event: any) {
    const files: FileList = event.target.files;
    const nuevosArchivos = Array.from(files);
    this.archivosSeleccionados.update((currentFiles) => {
      let updated = [...currentFiles];
      for (const archivo of nuevosArchivos) {
        if (updated.length >= 3) {
          Swal.fire({
            icon: 'warning',
            title: 'Límite alcanzado',
            text: 'Ya alcanzaste el máximo de 3 imágenes.',
            confirmButtonText: 'Entendido',
            confirmButtonColor: '#f0ad4e'
          });
          break;
        }
        const yaExiste = updated.some(
          (f) => f.name === archivo.name && f.size === archivo.size
        );

        if (!yaExiste) {
          updated.push(archivo);
        }
      }
      return updated;
    });
    event.target.value = '';
  }

  removerImagen(index: number, fileInput: HTMLInputElement) {
    this.archivosSeleccionados.update((files) => files.filter((_, i) => i !== index));
    if (this.archivosSeleccionados().length === 0) {
      fileInput.value = '';
    }
  }

  registrarTour() {
    if (this.tourForm.invalid) {
      Swal.fire({
        icon: 'warning',
        title: 'Campos incompletos',
        text: 'Por favor completa todos los campos obligatorios.',
        confirmButtonText: 'Entendido',
        confirmButtonColor: '#f0ad4e'
      });
      return;
    }

    this.asociadoService
      .crearTourConImagenes(this.tourForm.value, this.archivosSeleccionados())
      .subscribe({
        next: (res) => {
          Swal.fire({
            icon: 'success',
            title: '¡Excelente!',
            text: '¡Tour creado con éxito con sus imágenes!',
            confirmButtonText: 'Aceptar',
            confirmButtonColor: '#28a745'
          }).then(() => {
            this.router.navigate(['/asociado/mis-tours']);
          });
        },
        error: (err) => {
          console.error('Error al crear tour:', err);
          Swal.fire({
            icon: 'error',
            title: 'Error de registro',
            text: 'Hubo un error al registrar el tour. Inténtalo de nuevo.',
            confirmButtonText: 'Cerrar',
            confirmButtonColor: '#d33'
          });
        },
      });
  }
}
