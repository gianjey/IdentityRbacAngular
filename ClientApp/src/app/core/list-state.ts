import { signal } from '@angular/core';
import { Observable } from 'rxjs';
import { apiErrors } from './api';
import { ListQuery, Paged } from './models';

// Stato di un elenco con ricerca, ordinamento per colonna e paginazione.
// Le righe arrivano dal server gia' filtrate, ordinate e tagliate alla pagina richiesta.
export class ListState<T> {
  readonly data = signal<Paged<T> | null>(null);
  readonly errors = signal<string[]>([]);
  readonly sort = signal('');
  readonly search = signal('');

  constructor(private readonly loader: (query: ListQuery) => Observable<Paged<T>>) {
    this.load(1);
  }

  load(page: number): void {
    this.loader({ sort: this.sort(), search: this.search(), page }).subscribe({
      next: (data) => {
        this.data.set(data);
        this.errors.set([]);
      },
      error: (error: unknown) => this.errors.set(apiErrors(error)),
    });
  }

  // Un clic sull'intestazione ordina per quella colonna, un secondo clic inverte l'ordine.
  toggleSort(column: string): void {
    this.sort.set(this.sort() === column ? column + '_desc' : column);
    this.load(this.data()?.page ?? 1);
  }

  find(text: string): void {
    this.search.set(text.trim());
    this.load(1);
  }
}
