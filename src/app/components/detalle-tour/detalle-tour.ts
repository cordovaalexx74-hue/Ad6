import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TourService } from '../../services/tour-service';
import { Auth } from '../../services/auth';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import Swal from 'sweetalert2';
import { MonedaPipe } from '../../pipes/moneda-pipe';
import { FechaFormatoPipe } from '../../pipes/fecha-formato-pipe';

@Component({
  selector: 'app-detalle-tour',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule,MonedaPipe,FechaFormatoPipe],
  templateUrl: './detalle-tour.html',
  styleUrl: './detalle-tour.css',
})
export class DetalleTour implements OnInit {
  tour: any = null;
  cantidadCupos: number = 1;

  nuevoComentario: string = '';
  calificacionSeleccionada: number = 5;

  puedeComentar: boolean = false;
  verificandoCompra: boolean = true;

  private apiUrl = 'http://localhost:3000/api';
  private backendUrl = 'http://localhost:3000';

  constructor(
    private activatedRoute: ActivatedRoute,
    private _toursService: TourService,
    private http: HttpClient,
    private cdRef: ChangeDetectorRef,
    private authService: Auth,
    private sanitizer: DomSanitizer,
  ) {}

  get usuarioLogueadoId(): number {
    const clienteId = this.authService.getClienteId();
    return clienteId ? Number(clienteId) : 0;
  }

  ngOnInit(): void {
    this.activatedRoute.params.subscribe((params) => {
      const idTour = +params['id'];
      this.cargarDetalleTour(idTour);
      this.verificarSiPuedeComentar(idTour);
    });
  }

  cargarDetalleTour(idTour: number) {
    this._toursService.getTourId(idTour).subscribe({
      next: (data: any) => {
        let objetoTour = Array.isArray(data) ? data[0] : data;
        console.log('DATOS DEL TOUR RECIBIDOS:', objetoTour);

        if (objetoTour) {
          this.tour = Object.keys(objetoTour).reduce((acc: any, key) => {
            acc[key.toLowerCase()] = objetoTour[key];
            return acc;
          }, {});

          this.tour.cupos_disponibles = Number(this.tour.cupos_disponibles ?? 0);

          const imagenesArray: string[] = [];

          if (
            this.tour.imagenes &&
            Array.isArray(this.tour.imagenes) &&
            this.tour.imagenes.length > 0
          ) {
            for (const imgObj of this.tour.imagenes) {
              let nombreImagen = '';

              if (typeof imgObj === 'string') {
                nombreImagen = imgObj;
              } else if (imgObj) {
                nombreImagen =
                  imgObj.ruta_imagen ||
                  imgObj.url ||
                  imgObj.imagen ||
                  imgObj.nombre_archivo ||
                  imgObj.ruta ||
                  imgObj.foto;
              }

              if (nombreImagen) {
                if (nombreImagen.startsWith('http')) {
                  imagenesArray.push(nombreImagen);
                } else {
                  const rutaLimpia = nombreImagen.replace(/^uploads\/?/, '');
                  imagenesArray.push(`${this.backendUrl}/uploads/${rutaLimpia}`);
                }
              }
            }
          }

          if (imagenesArray.length === 0) {
            const nombreImagen =
              this.tour.imagen || this.tour.foto || this.tour.url_imagen || this.tour.imagen_url;

            if (nombreImagen) {
              if (nombreImagen.startsWith('http')) {
                imagenesArray.push(nombreImagen);
              } else {
                const rutaLimpia = nombreImagen.replace(/^uploads\/?/, '');
                imagenesArray.push(`${this.backendUrl}/uploads/${rutaLimpia}`);
              }
            }
          }

          while (imagenesArray.length < 3) {
            imagenesArray.push('assets/noimagen.jpg');
          }

          this.tour.imagenesFinal = imagenesArray;
          this.tour.imagenFinal = imagenesArray[0];

          if (this.cantidadCupos > this.tour.cupos_disponibles) {
            this.cantidadCupos = this.tour.cupos_disponibles > 0 ? 1 : 0;
          }
        } else {
          this.tour = null;
        }

        this.cdRef.detectChanges();
      },
      error: (err) => {
        console.error('Error al traer el detalle:', err);
      },
    });
  }

  get esSuperadmin(): boolean {
    return this.authService.hasRole('superadmin');
  }

  get tourSuspendido(): boolean {
    return this.tour?.estado === 'suspendido';
  }

  suspenderTour() {
    Swal.fire({
      title: 'Suspender tour',
      input: 'textarea',
      inputLabel: 'Motivo de la suspensión',
      inputPlaceholder: 'Explica por qué se suspende este tour...',
      showCancelButton: true,
      confirmButtonText: 'Suspender',
      confirmButtonColor: '#d33',
      cancelButtonText: 'Cancelar',
      inputValidator: (value) => {
        if (!value || !value.trim()) {
          return 'Debes escribir un motivo';
        }
        return null;
      },
    }).then((result) => {
      if (result.isConfirmed) {
        this.http
          .put(`${this.apiUrl}/superadmin/tours/${this.tour.idtour}/suspender`, {
            motivo: result.value,
          })
          .subscribe({
            next: () => {
              Swal.fire({
                icon: 'success',
                title: 'Tour suspendido',
                text: 'El tour ya no aparece disponible para nuevas compras.',
                timer: 2000,
                showConfirmButton: false,
              });
              this.cargarDetalleTour(this.tour.idtour);
            },
            error: (err) => {
              Swal.fire({
                icon: 'error',
                title: 'Error',
                text: err.error?.mensaje || 'No se pudo suspender el tour.',
                confirmButtonColor: '#d33',
              });
            },
          });
      }
    });
  }

  habilitarTour() {
    Swal.fire({
      title: '¿Habilitar este tour?',
      text: 'Volverá a estar disponible para nuevas compras.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, habilitar',
      confirmButtonColor: '#28a745',
      cancelButtonText: 'Cancelar',
    }).then((result) => {
      if (result.isConfirmed) {
        this.http
          .put(`${this.apiUrl}/superadmin/tours/${this.tour.idtour}/habilitar`, {})
          .subscribe({
            next: () => {
              Swal.fire({
                icon: 'success',
                title: 'Tour habilitado',
                timer: 1500,
                showConfirmButton: false,
              });
              this.cargarDetalleTour(this.tour.idtour);
            },
            error: (err) => {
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
  verificarSiPuedeComentar(idTour: number) {
    const clienteId = this.authService.getClienteId();

    if (!clienteId) {
      this.puedeComentar = false;
      this.verificandoCompra = false;
      this.cdRef.detectChanges();
      return;
    }

    this.verificandoCompra = true;
    this.http
      .get<any>(`${this.apiUrl}/opiniones/verificar-compra/${idTour}/${clienteId}`)
      .subscribe({
        next: (res) => {
          this.puedeComentar = !!res.haComprado;
          this.verificandoCompra = false;
          this.cdRef.detectChanges();
        },
        error: (err) => {
          console.error('Error al verificar la compra:', err);
          this.puedeComentar = false;
          this.verificandoCompra = false;
          this.cdRef.detectChanges();
        },
      });
  }

  cambiarCupos(cambio: number) {
    const nuevoValor = this.cantidadCupos + cambio;
    const maxCupos = this.tour?.cupos_disponibles || 0;
    if (nuevoValor >= 1 && nuevoValor <= maxCupos) {
      this.cantidadCupos = nuevoValor;
    }
  }

  calcularSubtotal(): number {
    return (this.tour?.precio || 0) * this.cantidadCupos;
  }

  calcularIva(): number {
    return this.calcularSubtotal() * 0.15;
  }

  calcularTotal(): number {
    return this.calcularSubtotal() + this.calcularIva();
  }

  // SC-01 / RF-38: el cliente elige la pasarela (Stripe o PayPal) antes de pagar.
  comprarTour(pasarela: 'stripe' | 'paypal' = 'stripe') {
    if (!this.tour || this.tour.cupos_disponibles <= 0) {
      Swal.fire({
        icon: 'error',
        title: 'Sin cupos disponibles',
        text: 'Este tour ya no tiene cupos disponibles.',
        confirmButtonColor: '#d33',
      });
      return;
    }

    const clienteId = this.authService.getClienteId();
    if (!clienteId) {
      Swal.fire({
        icon: 'warning',
        title: 'Iniciar sesión',
        text: '¡Debes iniciar sesión para poder realizar una compra!',
        confirmButtonText: 'Entendido',
        confirmButtonColor: '#f0ad4e',
      });
      return;
    }

    const payload = {
      idcliente: Number(clienteId),
      idtour: this.tour.idtour,
      cantidad_cupos: this.cantidadCupos,
    };

    const endpoint =
      pasarela === 'paypal' ? `${this.apiUrl}/pagos/paypal/crear-orden` : `${this.apiUrl}/pagos/crear-checkout`;

    this.http.post<any>(endpoint, payload).subscribe({
      next: (res) => {
        if (res && res.url) {
          window.location.href = res.url;
        } else {
          Swal.fire({
            icon: 'error',
            title: 'Error',
            text: 'No se recibió una URL válida para procesar el pago.',
            confirmButtonColor: '#d33',
          });
        }
      },
      error: (err) => {
        console.error('Error al iniciar el pago:', err);
        Swal.fire({
          icon: 'error',
          title: 'Error en el pago',
          text: err.error?.error || 'Ocurrió un error al iniciar el proceso de pago.',
          confirmButtonColor: '#d33',
        });
      },
    });
  }

  eliminarResena(idOpinion: number) {
    Swal.fire({
      title: '¿Estás seguro?',
      text: '¿Deseas eliminar este comentario?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    }).then((result) => {
      if (result.isConfirmed) {
        const clienteId = this.authService.getClienteId();

        this.http
          .delete(`${this.apiUrl}/opiniones/${idOpinion}`, {
            body: { idcliente: Number(clienteId) },
          })
          .subscribe({
            next: (res: any) => {
              Swal.fire({
                icon: 'success',
                title: 'Eliminada',
                text: '¡Reseña eliminada con éxito!',
                timer: 1500,
                showConfirmButton: false,
              });
              this.cargarDetalleTour(this.tour.idtour);
            },
            error: (err) => {
              console.error('Error al eliminar la reseña:', err);
              Swal.fire({
                icon: 'error',
                title: 'Error',
                text: err.error?.mensaje || 'No se pudo eliminar el comentario.',
                confirmButtonColor: '#d33',
              });
            },
          });
      }
    });
  }

  enviarResena() {
    const clienteId = this.authService.getClienteId();
    if (!clienteId) {
      Swal.fire({
        icon: 'warning',
        title: 'Iniciar sesión',
        text: '¡Debes iniciar sesión para poder dejar una reseña!',
        confirmButtonText: 'Entendido',
        confirmButtonColor: '#f0ad4e',
      });
      return;
    }

    if (!this.puedeComentar) {
      Swal.fire({
        icon: 'warning',
        title: 'Acceso denegado',
        text: 'Solo puedes dejar una reseña si has comprado este tour.',
        confirmButtonText: 'Entendido',
        confirmButtonColor: '#f0ad4e',
      });
      return;
    }

    if (!this.nuevoComentario.trim()) {
      Swal.fire({
        icon: 'warning',
        title: 'Comentario vacío',
        text: 'Por favor escribe un comentario.',
        confirmButtonText: 'Entendido',
        confirmButtonColor: '#f0ad4e',
      });
      return;
    }

    const payload = {
      idcliente: Number(clienteId),
      idtour: this.tour.idtour,
      calificacion: Number(this.calificacionSeleccionada),
      comentario: this.nuevoComentario,
    };

    this.http.post(`${this.apiUrl}/opiniones/comentar`, payload).subscribe({
      next: (res: any) => {
        Swal.fire({
          icon: 'success',
          title: '¡Publicado!',
          text: '¡Reseña publicada con éxito!',
          confirmButtonText: 'Aceptar',
          confirmButtonColor: '#28a745',
        });
        this.nuevoComentario = '';
        this.cargarDetalleTour(this.tour.idtour);
      },
      error: (err) => {
        console.error('Error al comentar:', err);
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: err.error?.error || 'No puedes dejar una reseña si no has comprado este tour.',
          confirmButtonColor: '#d33',
        });
      },
    });
  }

  obtenerUrlMapaSegura(): SafeResourceUrl {
    let terminoBusqueda = '';
    if (this.tour && this.tour.ubicacion_maps) {
      const ubicacion = this.tour.ubicacion_maps.trim();
      if (ubicacion.includes('maps/embed') || ubicacion.includes('output=embed')) {
        return this.sanitizer.bypassSecurityTrustResourceUrl(ubicacion);
      }
      if (ubicacion.includes('@')) {
        const partes = ubicacion.split('@')[1].split(',');
        if (partes.length >= 2) {
          terminoBusqueda = `${partes[0]},${partes[1]}`;
        }
      }
      if (!terminoBusqueda && ubicacion.includes('google.com/maps')) {
        if (ubicacion.includes('q=')) {
          terminoBusqueda = ubicacion.split('q=')[1].split('&')[0];
        } else if (ubicacion.includes('/place/')) {
          const match = ubicacion.match(/place\/([^\/]+)/);
          if (match && match[1]) {
            terminoBusqueda = decodeURIComponent(match[1].replace(/\+/g, ' '));
          }
        }
      }
      if (!terminoBusqueda && !ubicacion.startsWith('http')) {
        terminoBusqueda = ubicacion;
      }
    }
    if (!terminoBusqueda && this.tour) {
      terminoBusqueda = this.tour.nombre || 'Ecuador';
    }
    const urlEmbed = `https://maps.google.com/maps?q=${encodeURIComponent(terminoBusqueda)}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
    return this.sanitizer.bypassSecurityTrustResourceUrl(urlEmbed);
  }
}
