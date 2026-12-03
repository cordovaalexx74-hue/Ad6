import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import Swal from 'sweetalert2';
import { MonedaPipe } from '../../pipes/moneda-pipe';

@Component({
  selector: 'app-mis-reservas',
  standalone: true,
  imports: [CommonModule, RouterLink,MonedaPipe],
  templateUrl: './mis-reservas.html',
  styleUrl: './mis-reservas.css',
})
export class MisReservas implements OnInit {
  reservas: any[] = [];
  cargando: boolean = true;
  private apiUrl = 'http://localhost:3000/api';

  // Guarda cuál reserva se está imprimiendo, para mostrar solo esa en @media print
  reservaAImprimirId: number | null = null;

  constructor(
    private http: HttpClient,
    private cdRef: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.cargarReservas();
  }

  cargarReservas() {
    const usuarioGuardado = JSON.parse(localStorage.getItem('usuario') || '{}');
    let clienteId = usuarioGuardado.idcliente || usuarioGuardado.id || '1';

    this.http.get(`${this.apiUrl}/reservas/cliente/${clienteId}`).subscribe({
      next: (data: any) => {
        if (Array.isArray(data)) {
          this.reservas = data;
        } else if (data && Array.isArray(data.reservas)) {
          this.reservas = data.reservas;
        } else if (data && Array.isArray(data.data)) {
          this.reservas = data.data;
        } else {
          this.reservas = [];
        }

        this.cargando = false;
        this.cdRef.detectChanges();
      },
      error: (err) => {
        console.error('Error al cargar las reservas:', err);
        this.cargando = false;
        this.cdRef.detectChanges();
        Swal.fire({
          icon: 'error',
          title: 'Error de carga',
          text: 'No se pudieron cargar tus reservas. Inténtalo de nuevo más tarde.',
          confirmButtonColor: '#d33',
        });
      },
    });
  }

  imprimirComprobante(reserva: any) {
    this.reservaAImprimirId = reserva.idreserva;
    this.cdRef.detectChanges();

    // Pequeño delay para asegurar que el DOM aplique la clase antes de imprimir
    setTimeout(() => {
      window.print();
      this.reservaAImprimirId = null;
      this.cdRef.detectChanges();
    }, 50);
  }
}
