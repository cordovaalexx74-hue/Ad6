import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-pago-reserva',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './pago-reserva.html',
  styleUrl: './pago-reserva.css',
})
export class PagoReserva implements OnInit {
  estadoPago: 'PROCESANDO' | 'EXITO' | 'CANCELADO' = 'PROCESANDO';
  codigoQr: string | null = null;
  pasarela: 'stripe' | 'paypal' = 'stripe';
  mensajeError: string | null = null;
  private apiUrl = 'http://localhost:3000/api';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
    private cdRef: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      const estado = params['estado'];
      this.pasarela = params['pasarela'] === 'paypal' ? 'paypal' : 'stripe';

      // SC-01 / RF-38: PayPal devuelve el id de la orden en el parámetro «token».
      if (this.pasarela === 'paypal') {
        const idorden = params['token'];
        if (estado === 'exito' && idorden) {
          this.confirmar(`${this.apiUrl}/pagos/paypal/capturar`, { idorden });
        } else {
          this.marcarCancelado();
        }
        return;
      }

      const sessionId = params['session_id'];
      if (estado === 'exito' && sessionId) {
        this.confirmar(`${this.apiUrl}/pagos/confirmar`, { session_id: sessionId });
      } else {
        this.marcarCancelado();
      }
    });
  }

  private confirmar(url: string, cuerpo: object): void {
    this.http.post<any>(url, cuerpo).subscribe({
      next: (res) => {
        this.codigoQr = res.codigo_qr || null;
        this.estadoPago = 'EXITO';
        this.cdRef.detectChanges();
      },
      error: (err) => {
        console.error('Error al confirmar el pago:', err);
        this.mensajeError = err.error?.error || null;
        this.marcarCancelado();
      },
    });
  }

  private marcarCancelado(): void {
    this.estadoPago = 'CANCELADO';
    this.cdRef.detectChanges();
  }

  verDetalleReserva(): void {
    this.router.navigate(['/mis-reservas']);
  }

  volverATours(): void {
    this.router.navigate(['/tour']);
  }
}
