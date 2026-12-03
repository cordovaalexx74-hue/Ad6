import { Component, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router, NavigationEnd } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Subscription, filter } from 'rxjs';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-asociado-mis-tours',
  imports: [CommonModule, RouterLink],
  templateUrl: './asociado-mis-tours.html',
  styleUrl: './asociado-mis-tours.css',
})
export class AsociadoMisTours implements OnInit, OnDestroy {
  tours = signal<any[]>([]);
  cargando = signal(true);
  errorMensaje = signal('');
  private routerSub!: Subscription;

  constructor(
    private http: HttpClient,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.obtenerTours();

    this.routerSub = this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => {
        this.cargando.set(true);
        this.obtenerTours();
      });
  }

  ngOnDestroy(): void {
    if (this.routerSub) {
      this.routerSub.unsubscribe();
    }
  }

  obtenerTours(): void {
    const usuarioGuardado = localStorage.getItem('usuario');
    const idUsuario = usuarioGuardado ? JSON.parse(usuarioGuardado).id : '1';

    const url = `http://localhost:3000/api/asociado/${idUsuario}/tours`;

    this.http.get<any[]>(url).subscribe({
      next: (data) => {
        this.tours.set(data || []);
        this.cargando.set(false);
      },
      error: (err) => {
        console.error('Error al obtener los tours:', err);
        this.errorMensaje.set('No se pudieron cargar tus tours.');
        this.cargando.set(false);
      },
    });
  }

  abrirModalApelar(tour: any): void {
    Swal.fire({
      title: 'Apelar Suspensión de Tour',
      html: `
        <div class="text-start mb-2">
          <strong>Tour:</strong> ${tour.nombre}<br>
          <span class="text-danger"><strong>Motivo:</strong> ${tour.motivo_suspension || 'No especificado'}</span>
        </div>
        <hr>
        <p class="small text-muted">Escribe tu apelación para enviarla al Superadmin:</p>
      `,
      input: 'textarea',
      inputPlaceholder: 'Escribe aquí los motivos de tu apelación...',
      inputAttributes: {
        autocapitalize: 'off'
      },
      showCancelButton: true,
      confirmButtonText: 'Enviar Apelación',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#28a745',
      cancelButtonColor: '#6c757d',
      preConfirm: (motivo) => {
        if (!motivo || !motivo.trim()) {
          Swal.showValidationMessage('El campo de apelación no puede estar vacío');
          return false;
        }
        return motivo;
      }
    }).then((result) => {
      if (result.isConfirmed && result.value) {
        const motivoApelacion = result.value;

        this.http.put(`http://localhost:3000/api/tours/${tour.idtour}/apelar`, { motivo: motivoApelacion })
          .subscribe({
            next: () => {
              Swal.fire({
                icon: 'success',
                title: '¡Enviado!',
                text: 'Apelación enviada con éxito.',
                confirmButtonColor: '#28a745',
                timer: 2000,
                showConfirmButton: false
              });
              this.obtenerTours();
            },
            error: (err) => {
              console.error('Error al enviar apelación:', err);
              Swal.fire({
                icon: 'error',
                title: 'Error',
                text: 'Hubo un error al enviar la apelación.',
                confirmButtonColor: '#d33'
              });
            }
          });
      }
    });
  }
}
