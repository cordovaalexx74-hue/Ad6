import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { Auth } from '../services/auth';
import Swal from 'sweetalert2';

export const authGuard: CanActivateFn = () => {
  const auth = inject(Auth);
  const router = inject(Router);

  if (auth.isLogged()) {
    return true;
  }

  Swal.fire({
    icon: 'warning',
    title: 'Inicia sesión',
    text: 'Debes iniciar sesión para acceder a esta página.',
    confirmButtonColor: '#d33',
  });
  router.navigate(['/home']);
  return false;
};
