import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { MonedaPipe } from '../../../pipes/moneda-pipe';
@Component({
  selector: 'app-asociado-reportes',
  standalone: true,
  imports: [CommonModule, MonedaPipe],
  templateUrl: './asociado-reportes.html',
  styleUrl: './asociado-reportes.css',
})
export class AsociadoReportes implements OnInit {
  cargando: boolean = true;

  estadisticas: any = {
    total_tours: 0,
    cupos_ocupados: 0,
    ingresos_estimados: 0,
  };

  resenas: any[] = [];

  private apiUrl = 'http://localhost:3000/api';

  constructor(
    private http: HttpClient,
    private cdRef: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.cargarDatos();
  }

  private obtenerIdUsuario(): string | null {
    const usuarioGuardado = JSON.parse(localStorage.getItem('usuario') || '{}');
    return usuarioGuardado.idusuario || usuarioGuardado.id || null;
  }

  cargarDatos(): void {
    const idusuario = this.obtenerIdUsuario();
    if (!idusuario) {
      this.cargando = false;
      return;
    }

    this.http.get<any>(`${this.apiUrl}/asociado/${idusuario}/reportes`).subscribe({
      next: (data) => {
        this.estadisticas = data;
        this.verificarCargaCompleta();
      },
      error: (err) => {
        console.error('Error al cargar estadísticas:', err);
        this.verificarCargaCompleta();
      },
    });

    this.http.get<any[]>(`${this.apiUrl}/asociado/${idusuario}/resenas`).subscribe({
      next: (data) => {
        this.resenas = Array.isArray(data) ? data : [];
        this.verificarCargaCompleta();
      },
      error: (err) => {
        console.error('Error al cargar reseñas:', err);
        this.verificarCargaCompleta();
      },
    });
  }

  private cargasListas = 0;
  private verificarCargaCompleta(): void {
    this.cargasListas++;
    if (this.cargasListas >= 2) {
      this.cargando = false;
    }
    this.cdRef.detectChanges();
  }

  promedioCalificacion(): string {
    if (this.resenas.length === 0) return '—';
    const suma = this.resenas.reduce((acc, r) => acc + Number(r.calificacion || 0), 0);
    return (suma / this.resenas.length).toFixed(1);
  }
}
