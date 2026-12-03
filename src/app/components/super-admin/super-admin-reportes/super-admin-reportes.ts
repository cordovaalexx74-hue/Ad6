import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { Reportes } from '../../../services/reportes';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-super-admin-reportes',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './super-admin-reportes.html',
  styleUrl: './super-admin-reportes.css',
})
export class SuperAdminReportes implements OnInit {
  reportes = signal<any>({
    totalAgencias: 0,
    totalTours: 0,
    totalDestinos: 0,
    usuariosPorRol: []
  });

  cargando = signal<boolean>(true);

  constructor(private reportesService: Reportes) {}

  ngOnInit(): void {
    this.cargarReportes();
  }

  cargarReportes(): void {
    this.cargando.set(true);
    this.reportesService.obtenerReportes().subscribe({
      next: (data) => {
        this.reportes.set(data);
        this.cargando.set(false);
      },
      error: (err) => {
        console.error('Error al cargar reportes:', err);
        this.cargando.set(false);
        Swal.fire({
          icon: 'error',
          title: 'Error de carga',
          text: 'No se pudieron cargar los reportes del sistema. Inténtalo de nuevo más tarde.',
          confirmButtonColor: '#d33',
        });
      }
    });
  }

  // Total de personal interno, usado para calcular porcentajes en las barras de distribución
  totalPersonal(): number {
    const roles = this.reportes().usuariosPorRol || [];
    return roles.reduce((acc: number, r: any) => acc + Number(r.total || 0), 0);
  }

  porcentajeRol(total: number): number {
    const totalGeneral = this.totalPersonal();
    return totalGeneral > 0 ? Math.round((total / totalGeneral) * 100) : 0;
  }
}
