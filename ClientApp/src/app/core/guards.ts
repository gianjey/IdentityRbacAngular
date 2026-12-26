import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { Auth } from './auth';

// Pagina riservata a chi ha fatto l'accesso.
export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(Auth);
  const router = inject(Router);
  // I privilegi possono essere cambiati da un amministratore: si rileggono a ogni cambio di pagina
  const me = await auth.load();
  return me.authenticated ? true : router.createUrlTree(['/account/login'], { queryParams: { returnUrl: state.url } });
};

// Pagina riservata a chi ha almeno uno dei privilegi indicati.
export function roleGuard(...roles: string[]): CanActivateFn {
  return async (_route, state) => {
    const auth = inject(Auth);
    const router = inject(Router);
    const me = await auth.load();
    if (!me.authenticated) {
      return router.createUrlTree(['/account/login'], { queryParams: { returnUrl: state.url } });
    }
    return auth.hasAny(...roles) ? true : router.createUrlTree(['/forbidden']);
  };
}

// Se il server risponde 401 o 403 a una chiamata (sessione scaduta, privilegio appena tolto)
// l'utente viene portato alla pagina di accesso o a quella di accesso negato.
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(Auth);
  const router = inject(Router);
  return next(request).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && request.url.startsWith('/api/') && !request.url.startsWith('/api/account/')) {
        if (error.status === 401) {
          void auth.load().then(() => router.navigate(['/account/login'], { queryParams: { returnUrl: router.url } }));
        } else if (error.status === 403) {
          void auth.load().then(() => router.navigate(['/forbidden'], { skipLocationChange: true }));
        }
      }
      return throwError(() => error);
    }),
  );
};
