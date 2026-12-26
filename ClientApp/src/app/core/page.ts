import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';

// Numero nell'indirizzo della pagina (/users/12/edit), oppure null per le pagine "new".
export function routeId(route: ActivatedRoute): number | null {
  const value = route.snapshot.paramMap.get('id');
  return value === null ? null : Number(value);
}

// Se l'elemento richiesto non esiste si mostra la pagina 404 lasciando l'indirizzo com'e'.
export function showNotFound(router: Router, error: unknown): boolean {
  if (error instanceof HttpErrorResponse && (error.status === 404 || error.status === 400)) {
    void router.navigate(['/not-found'], { skipLocationChange: true });
    return true;
  }
  return false;
}
