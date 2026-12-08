import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../services/auth';

export const authGuard: CanActivateFn = async (ruta) => {
  const auth = inject(Auth);
  const router = inject(Router);

  try {
    await auth.me();
    return true;
  } catch (error) {
    auth.motivoRedireccion = error instanceof Error ? error.message : null;
    const destino = ruta.url.join('/');
    await router.navigate(
      ['/login'],
      destino ? { queryParams: { returnUrl: `/${destino}` } } : undefined
    );
    return false;
  }
};
