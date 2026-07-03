import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { Auth } from './auth';

export const AuthGuard: CanActivateFn = (route, state) => {
  const auth = inject(Auth);
  const router = inject(Router);
  const isLoggedIn = auth.getIsLoggedIn()();
  if (!isLoggedIn) return router.parseUrl('/login');
  return true;
};