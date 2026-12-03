import { Component, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router, NavigationEnd } from '@angular/router';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { Subscription, filter } from 'rxjs';

@Component({
  selector: 'app-asociado-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './asociado-dashboard.html',
})
export class AsociadoDashboard implements OnInit, OnDestroy {
  totalTours = signal(0);
  cuposOcupados = signal(0);
  ingresosEstimados = signal(0);
  cargando = signal(true);
  errorMensaje = signal('');
  private routerSub!: Subscription;

  constructor(
    private http: HttpClient,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.obtenerEstadisticas();

    this.routerSub = this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => {
        this.cargando.set(true);
        this.obtenerEstadisticas();
      });
  }

  ngOnDestroy(): void {
    if (this.routerSub) {
      this.routerSub.unsubscribe();
    }
  }

  obtenerEstadisticas(): void {
    const usuarioGuardado = localStorage.getItem('usuario');
    const idUsuario = usuarioGuardado ? JSON.parse(usuarioGuardado).id : '1';
    const url = `http://localhost:3000/api/asociado/${idUsuario}/reportes`;

    this.http.get<any>(url).subscribe({
      next: (data) => {
        this.totalTours.set(data.total_tours || 0);
        this.cuposOcupados.set(data.cupos_ocupados || 0);
        this.ingresosEstimados.set(data.ingresos_estimados || 0);
        this.cargando.set(false);
      },
      error: (err) => {
        console.error('Error al obtener estadísticas:', err);
        this.errorMensaje.set('No se pudieron cargar las estadísticas del servidor.');
        this.cargando.set(false);
      },
    });
  }
}
