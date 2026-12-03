import { Component, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Asociado } from '../../../services/asociado';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-asociado-editar-tour',
  imports: [CommonModule, ReactiveFormsModule,RouterLink],
  templateUrl: './asociado-editar-tour.html',
  styleUrl: './asociado-editar-tour.css',
})
export class AsociadoEditarTour implements OnInit {
  tourForm: FormGroup;
  destinosList = signal<any[]>([]);
  archivosSeleccionados: File[] = [];
  imagenesActuales = signal<any[]>([]);
  idtour!: string;
  cargando = signal(true);

  constructor(
    private fb: FormBuilder,
    private asociadoService: Asociado,
    private router: Router,
    private route: ActivatedRoute,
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
    this.idtour = this.route.snapshot.paramMap.get('id') || '';

    this.asociadoService.getDestinos().subscribe({
      next: (data) => this.destinosList.set(data),
      error: (err) => console.error('Error al cargar los destinos:', err),
    });

    this.asociadoService.obtenerTourPorId(this.idtour).subscribe({
      next: (tour) => {
        this.tourForm.patchValue({
          iddestino: tour.iddestino,
          nombre: tour.nombre,
          descripcion: tour.descripcion,
          cupos_totales: tour.cupos_totales,
          precio: tour.precio,
          fecha_inicio: tour.fecha_inicio ? tour.fecha_inicio.substring(0, 10) : '',
          fecha_retorno: tour.fecha_retorno ? tour.fecha_retorno.substring(0, 10) : '',
          ubicacion_maps: tour.ubicacion_maps,
        });
        this.imagenesActuales.set(tour.imagenes || []);
        this.cargando.set(false);
      },
      error: (err) => {
        console.error('Error al cargar el tour:', err);
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: 'No se pudo cargar el tour.',
          confirmButtonColor: '#d33',
        });
        this.cargando.set(false);
      },
    });
  }

  onFileSelected(event: any) {
    const files: FileList = event.target.files;
    const nuevosArchivos = Array.from(files);
    const totalActual = this.imagenesActuales().length + this.archivosSeleccionados.length;
    const espacioDisponible = 3 - totalActual;

    if (espacioDisponible <= 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Límite alcanzado',
        text: 'Ya alcanzaste el máximo de 3 imágenes. Elimina alguna para agregar otra.',
        confirmButtonColor: '#f0ad4e',
      });
      event.target.value = '';
      return;
    }

    for (const archivo of nuevosArchivos) {
      if (this.archivosSeleccionados.length >= espacioDisponible) {
        Swal.fire({
          icon: 'warning',
          title: 'Límite alcanzado',
          text: 'Ya alcanzaste el máximo de 3 imágenes.',
          confirmButtonColor: '#f0ad4e',
        });
        break;
      }
      const yaExiste = this.archivosSeleccionados.some(
        (f) => f.name === archivo.name && f.size === archivo.size,
      );
      if (!yaExiste) {
        this.archivosSeleccionados.push(archivo);
      }
    }

    event.target.value = '';
  }

  removerImagen(index: number, fileInput: HTMLInputElement) {
    this.archivosSeleccionados.splice(index, 1);
    if (this.archivosSeleccionados.length === 0) {
      fileInput.value = '';
    }
  }

  eliminarImagenActual(idimagen: number) {
    Swal.fire({
      title: '¿Estás seguro?',
      text: '¿Seguro que deseas eliminar esta imagen?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    }).then((result) => {
      if (result.isConfirmed) {
        this.asociadoService.eliminarImagenTour(this.idtour, idimagen).subscribe({
          next: () => {
            this.imagenesActuales.update((imgs) => imgs.filter((img) => img.idimagen !== idimagen));
            Swal.fire({
              icon: 'success',
              title: 'Eliminada',
              text: 'La imagen ha sido eliminada con éxito.',
              timer: 1500,
              showConfirmButton: false,
            });
          },
          error: (err) => {
            console.error('Error al eliminar imagen:', err);
            Swal.fire({
              icon: 'error',
              title: 'Error',
              text: 'No se pudo eliminar la imagen.',
              confirmButtonColor: '#d33',
            });
          },
        });
      }
    });
  }

  guardarCambios() {
    if (this.tourForm.invalid) {
      Swal.fire({
        icon: 'warning',
        title: 'Campos incompletos',
        text: 'Por favor completa todos los campos obligatorios.',
        confirmButtonColor: '#f0ad4e',
      });
      return;
    }

    this.asociadoService
      .actualizarTourConImagenes(this.idtour, this.tourForm.value, this.archivosSeleccionados)
      .subscribe({
        next: (res) => {
          Swal.fire({
            icon: 'success',
            title: '¡Actualizado!',
            text: '¡Tour actualizado con éxito!',
            confirmButtonText: 'Aceptar',
            confirmButtonColor: '#28a745',
          }).then(() => {
            this.router.navigate(['/asociado/mis-tours']);
          });
        },
        error: (err) => {
          console.error('Error al actualizar tour:', err);
          Swal.fire({
            icon: 'error',
            title: 'Error',
            text: 'Hubo un error al actualizar el tour.',
            confirmButtonColor: '#d33',
          });
        },
      });
  }
}
