import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink, NavigationEnd } from '@angular/router';
import { TourService, TourData, DestinoData } from '../../services/tour-service';
import { Auth } from '../../services/auth';
import { Subscription, filter } from 'rxjs';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-tour',
  standalone: true,
  imports: [RouterLink, CommonModule, FormsModule],
  templateUrl: './tour.html',
  styleUrl: './tour.css',
})
export class Tour implements OnInit, OnDestroy {
  misTours: TourData[] = [];
  toursFiltrados: TourData[] = [];
  listaDestinos: DestinoData[] = [];
  ciudadSeleccionada: string = '';
  private routerSub!: Subscription;

  constructor(
    private _toursService: TourService,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
    private authService: Auth,
  ) {}

  ngOnInit(): void {
    this.cargarDatosTours();

    this.routerSub = this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => {
        if (this.router.url.includes('/tour')) {
          this.cargarDatosTours();
        }
      });
  }

  ngOnDestroy(): void {
    if (this.routerSub) {
      this.routerSub.unsubscribe();
    }
  }

  cargarDatosTours(): void {
    const esSuperadmin = this.authService.hasRole('superadmin');
    const tours$ = esSuperadmin
      ? this._toursService.getToursSuperadmin()
      : this._toursService.getTours();

    tours$.subscribe({
      next: (data: any) => {
        const arrayTours = Array.isArray(data) ? data : data.tours || data.data || [];
        this.misTours = arrayTours;

        const ciudadDesdeUrl = this.route.snapshot.queryParamMap.get('ciudad');
        if (ciudadDesdeUrl) {
          this.seleccionarCiudad(ciudadDesdeUrl);
        } else {
          this.ciudadSeleccionada = '';
          this.toursFiltrados = arrayTours;
        }

        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al cargar tours:', err);
        Swal.fire({
          icon: 'error',
          title: 'Error de carga',
          text: 'No se pudieron cargar los tours disponibles.',
          confirmButtonColor: '#d33',
        });
      },
    });

    this._toursService.getDestinos().subscribe({
      next: (data: any) => {
        const arrayDestinos = Array.isArray(data) ? data : data.destinos || data.data || [];
        this.listaDestinos = arrayDestinos;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al cargar destinos:', err);
      },
    });
  }

  seleccionarCiudad(ciudad: string): void {
    this.ciudadSeleccionada = ciudad;

    if (!ciudad || ciudad.trim() === '') {
      this.toursFiltrados = this.misTours;
    } else {
      this.toursFiltrados = this.misTours.filter(
        (tour: any) =>
          tour.destino_ciudad && tour.destino_ciudad.toLowerCase() === ciudad.toLowerCase(),
      );
    }
    this.cdr.detectChanges();
  }

  verTour(id: number): void {
    this.router.navigate(['/detalle-tour', id]);
  }

  trackByDestino(index: number, destino: any): number {
    return destino.iddestino;
  }
}
