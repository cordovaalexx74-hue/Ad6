import { ChangeDetectorRef, Component } from '@angular/core';
import { TourService } from '../../services/tour-service';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-home',
  imports: [RouterLink,CommonModule],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  tours: any[] = [];

  constructor(
    private tourService: TourService,
    private router: Router,
    private cdRef: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.tourService.getTours().subscribe({
      next: (data) => {
        this.tours = data;
        this.cdRef.detectChanges();
      },
      error: (err) => {
        console.error('Error cargando tours dinámicos en el inicio:', err);
      },
    });
  }
  calcularDuracion(destino: any): string {
    if (!destino.fecha_inicio || !destino.fecha_retorno) return 'Duración no especificada';

    const inicio = new Date(destino.fecha_inicio);
    const retorno = new Date(destino.fecha_retorno);
    const diffMs = retorno.getTime() - inicio.getTime();
    const dias = Math.round(diffMs / (1000 * 60 * 60 * 24)) + 1;

    if (dias <= 1) return '1 día';
    return `${dias} días`;
  }
  verTour(id: number): void {
    this.router.navigate(['/detalle-tour', id]);
  }
}
