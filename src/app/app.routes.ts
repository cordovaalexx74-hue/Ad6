import { Routes } from '@angular/router';
import { Home } from './components/home/home';
import { RegisterUsuario } from './components/register-usuario/register-usuario';
import { Tour } from './components/tour/tour';
import { DetalleTour } from './components/detalle-tour/detalle-tour';
import { AsociadoDashboard } from './components/asociado/asociado-dashboard/asociado-dashboard';
import { AsociadoMisTours } from './components/asociado/asociado-mis-tours/asociado-mis-tours';
import { AsociadoCrearTour } from './components/asociado/asociado-crear-tour/asociado-crear-tour';
import { AsociadoReportes } from './components/asociado/asociado-reportes/asociado-reportes';
import { Verificador } from './components/verificador/verificador';
import { TrabajaConNosotros } from './components/trabaja-con-nosotros/trabaja-con-nosotros';
import { SuperAdminSolicitudes } from './components/super-admin/super-admin-solicitudes/super-admin-solicitudes';
import { SuperAdminUsuarios } from './components/super-admin/super-admin-usuarios/super-admin-usuarios';
import { SuperAdminTours } from './components/super-admin/super-admin-tours/super-admin-tours';
import { SuperAdminReportes } from './components/super-admin/super-admin-reportes/super-admin-reportes';
import { AsociadoCrearVerificador } from './components/asociado/asociado-crear-verificador/asociado-crear-verificador';
import { AsociadoEditarTour } from './components/asociado/asociado-editar-tour/asociado-editar-tour';
import { MisReservas } from './components/mis-reservas/mis-reservas';
import { Perfil } from './components/perfil/perfil';
import { PagoReserva } from './components/pago-reserva/pago-reserva';

// Importa tus guards creados
import { authGuard } from './guards/auth-guard';
import { roleGuard } from './guards/role-guard';

export const routes: Routes = [
  // Rutas públicas
  { path: 'home', component: Home },
  { path: 'tour', component: Tour },
  { path: 'tours', redirectTo: 'tour', pathMatch: 'full' },
  { path: 'registroUsuario', component: RegisterUsuario },
  { path: 'detalle-tour/:id', component: DetalleTour },
  { path: 'trabaja-con-nosotros', component: TrabajaConNosotros },


  // Rutas que requieren al menos estar logueado (Cliente / General)
  { path: 'perfil', component: Perfil, canActivate: [authGuard] },
  { path: 'mis-reservas', component: MisReservas, canActivate: [authGuard] },
  { path: 'pago-reserva', component: PagoReserva, canActivate: [authGuard] },

  // Rutas de Asociado (Protegidas por rol)
  { path: 'asociado/dashboard', component: AsociadoDashboard, canActivate: [roleGuard], data: { roles: ['asociado'] } },
  { path: 'asociado/mis-tours', component: AsociadoMisTours, canActivate: [roleGuard], data: { roles: ['asociado'] } },
  { path: 'asociado/crear-tour', component: AsociadoCrearTour, canActivate: [roleGuard], data: { roles: ['asociado'] } },
  { path: 'asociado/reportes', component: AsociadoReportes, canActivate: [roleGuard], data: { roles: ['asociado'] } },
  { path: 'asociado/editar-tour/:id', component: AsociadoEditarTour, canActivate: [roleGuard], data: { roles: ['asociado'] } },
  { path: 'asociado/crear-verificador', component: AsociadoCrearVerificador, canActivate: [roleGuard], data: { roles: ['asociado'] } },
  { path: 'asociado', redirectTo: 'asociado/dashboard', pathMatch: 'full' },

  // Rutas de Superadmin (Protegidas por rol)
  { path: 'superadmin/solicitudes', component: SuperAdminSolicitudes, canActivate: [roleGuard], data: { roles: ['superadmin'] } },
  { path: 'superadmin/usuarios', component: SuperAdminUsuarios, canActivate: [roleGuard], data: { roles: ['superadmin'] } },
  { path: 'superadmin/tours', component: SuperAdminTours, canActivate: [roleGuard], data: { roles: ['superadmin'] } },
  { path: 'superadmin/reportes', component: SuperAdminReportes, canActivate: [roleGuard], data: { roles: ['superadmin'] } },
  //Ruta Verificador
  { path: 'test-verificador', component: Verificador, canActivate: [roleGuard], data: { roles: ['verificador'] } },
  // Comodín para rutas no encontradas
  { path: '**', component: Home },
];
