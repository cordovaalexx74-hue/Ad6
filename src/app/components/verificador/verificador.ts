import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, OnDestroy, ElementRef, ViewChild, signal } from '@angular/core';
import jsQR from 'jsqr';
import { Auth } from '../../services/auth';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-verificador',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './verificador.html',
  styleUrl: './verificador.css',
})
export class Verificador implements OnInit, OnDestroy {
  fechaActual = signal(new Date());

  tours = signal<any[]>([]);
  pasajeros = signal<any[]>([]);
  tourSeleccionadoId = signal<number | null>(null);

  mensajeQr = signal('');
  esExitoQr = signal(false);

  @ViewChild('videoElement') videoElement!: ElementRef<HTMLVideoElement>;
  @ViewChild('canvasElement') canvasElement!: ElementRef<HTMLCanvasElement>;

  private mediaStream: MediaStream | null = null;
  private scanningInterval: any = null;

  private apiUrl = 'http://localhost:3000/api';

  constructor(
    private http: HttpClient,
    private _authService: Auth,
  ) {}

  ngOnInit(): void {
    this.cargarToursAgencia();
  }

  ngOnDestroy(): void {
    this.detenerCamara();
  }

  cargarToursAgencia() {
    const usuarioStr = localStorage.getItem('usuario');
    let idUsuarioActual: string | null = null;

    if (usuarioStr) {
      try {
        const usuario = JSON.parse(usuarioStr);
        idUsuarioActual = usuario.idusuario || usuario.id;
      } catch (e) {
        console.error('Error al leer el usuario del localStorage', e);
      }
    }

    if (!idUsuarioActual) {
      console.warn('No hay una sesión de usuario válida.');
      return;
    }

    console.log('Consultando tours para el usuario ID:', idUsuarioActual);


    this.http.get<any[]>(`${this.apiUrl}/verificador/tours/agencia/${idUsuarioActual}`).subscribe({
      next: (data) => {
        this.tours.set([...data]);
        if (this.tours().length > 0) {
          this.seleccionarTour(this.tours()[0].idtour);
        }
      },
      error: (err) => {
        console.error('Error al cargar tours:', err);
        Swal.fire({
          icon: 'error',
          title: 'Error de carga',
          text: 'No se pudieron cargar los tours asignados.',
          confirmButtonColor: '#d33',
        });
      },
    });
  }

  seleccionarTour(idTour: number) {
    this.tourSeleccionadoId.set(idTour);

    this.http.get<any[]>(`${this.apiUrl}/verificador/reservas/tour/${idTour}`).subscribe({
      next: (data) => {
        this.pasajeros.set([...data]);
      },
      error: (err) => {
        console.error('Error al cargar pasajeros:', err);
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: 'No se pudo cargar la lista de pasajeros para este tour.',
          confirmButtonColor: '#d33',
        });
      },
    });
  }

  realizarCheckIn(idReserva: number) {
    this.http.put(`${this.apiUrl}/verificador/reservas/checkin/${idReserva}`, {}).subscribe({
      next: () => {
        Swal.fire({
          icon: 'success',
          title: 'Check-in realizado',
          text: 'El pasajero ha sido validado correctamente.',
          timer: 1500,
          showConfirmButton: false,
        });
        const idActual = this.tourSeleccionadoId();
        if (idActual) {
          this.seleccionarTour(idActual);
        }
      },
      error: (err) => {
        console.error('Error al realizar check-in:', err);
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: err.error?.mensaje || 'No se pudo completar el check-in.',
          confirmButtonColor: '#d33',
        });
      },
    });
  }

  async iniciarCamara() {
    this.mensajeQr.set('');
    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });

      setTimeout(() => {
        if (this.videoElement && this.videoElement.nativeElement) {
          const video = this.videoElement.nativeElement;
          video.srcObject = this.mediaStream;
          video.setAttribute('playsinline', 'true');
          video.play();
          this.empezarLecturaQR();
        }
      }, 100);
    } catch (err) {
      console.error('Error al acceder a la cámara nativa:', err);
      this.mensajeQr.set('No se pudo acceder a la cámara. Usa el ingreso manual.');
      this.esExitoQr.set(false);
      Swal.fire({
        icon: 'warning',
        title: 'Cámara no disponible',
        text: 'No se pudo acceder a la cámara. Comprueba los permisos o usa el ingreso manual.',
        confirmButtonColor: '#f0ad4e',
      });
    }
  }

  detenerCamara() {
    if (this.scanningInterval) {
      clearInterval(this.scanningInterval);
      this.scanningInterval = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }
  }

  empezarLecturaQR() {
    const canvasEl = this.canvasElement.nativeElement;
    const canvasContext = canvasEl.getContext('2d', { willReadFrequently: true });
    const video = this.videoElement.nativeElement;

    this.scanningInterval = setInterval(() => {
      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        canvasEl.height = video.videoHeight;
        canvasEl.width = video.videoWidth;
        canvasContext?.drawImage(video, 0, 0, canvasEl.width, canvasEl.height);

        const imageData = canvasContext?.getImageData(0, 0, canvasEl.width, canvasEl.height);
        if (imageData) {
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'dontInvert',
          });

          if (code) {
            this.detenerCamara();
            this.onCodeScanned(code.data);
          }
        }
      }
    }, 150);
  }

  onCodeScanned(codigoLeido: string) {
    if (!codigoLeido) return;
    console.log('QR escaneado:', codigoLeido);
    this.mensajeQr.set('Procesando código QR...');
    this.esExitoQr.set(false);

    this.http.put(`${this.apiUrl}/verificador/reservas/checkin-qr`, { codigo_qr: codigoLeido }).subscribe({
      next: () => {
        this.mensajeQr.set('¡Check-in exitoso! Pasajero validado correctamente.');
        this.esExitoQr.set(true);
        Swal.fire({
          icon: 'success',
          title: '¡QR Validado!',
          text: '¡Check-in exitoso! Pasajero validado correctamente.',
          timer: 2000,
          showConfirmButton: false,
        });
      },
      error: (err) => {
        console.error('Error al validar QR:', err);
        const errorMsg = err.error?.error || 'El código QR no es válido o ya fue utilizado.';
        this.mensajeQr.set(errorMsg);
        this.esExitoQr.set(false);
        Swal.fire({
          icon: 'error',
          title: 'QR inválido',
          text: errorMsg,
          confirmButtonColor: '#d33',
        });
      },
    });
  }
}
