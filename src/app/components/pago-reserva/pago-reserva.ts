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
      const sessionId = params['session_id'];

      if (estado === 'exito' && sessionId) {
        this.confirmarPago(sessionId);
      } else {
        this.estadoPago = 'CANCELADO';
        this.cdRef.detectChanges();
      }
    });
  }

  confirmarPago(sessionId: string): void {
    this.http.post<any>(`${this.apiUrl}/pagos/confirmar`, { session_id: sessionId }).subscribe({
      next: (res) => {
        this.codigoQr = res.codigo_qr || null;
        this.estadoPago = 'EXITO';
        this.cdRef.detectChanges();
      },
      error: (err) => {
        console.error('Error al confirmar el pago:', err);
        this.estadoPago = 'CANCELADO';
        this.cdRef.detectChanges();
      },
    });
  }

  verDetalleReserva(): void {
    this.router.navigate(['/mis-reservas']);
  }

  volverATours(): void {
    this.router.navigate(['/tour']);
  }
}
