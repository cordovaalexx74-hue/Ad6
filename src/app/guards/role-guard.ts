import { CanActivateFn, ActivatedRouteSnapshot, Router } from '@angular/router';
import { inject } from '@angular/core';
import { Auth } from '../services/auth';
import Swal from 'sweetalert2';

export const roleGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const auth = inject(Auth);
  const router = inject(Router);
  const rolesPermitidos = route.data['roles'] as string[] | undefined;

  if (!auth.isLogged()) {
    Swal.fire({
      icon: 'warning',
      title: 'Inicia sesión',
      text: 'Debes iniciar sesión para acceder a esta página.',
      confirmButtonColor: '#d33',
    });
    router.navigate(['/home']);
    return false;
  }

  if (rolesPermitidos && !auth.hasRole(...rolesPermitidos)) {
    Swal.fire({
      icon: 'error',
      title: 'No autorizado',
      text: 'No tienes permisos para acceder a esta sección.',
      confirmButtonColor: '#d33',
    });
    router.navigate(['/home']);
    return false;
  }

  return true;
};
