import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Articolo, Group, GroupDetails, LinkResponse, ListQuery, NamedItem, Paged, Role, RoleDetails, User, UserDetails } from './models';

// Le cinque operazioni comuni a privilegi, gruppi, utenti e articoli.
export class Crud<TRow, TDetails> {
  constructor(private readonly http: HttpClient, private readonly base: string) {}

  list(query: ListQuery): Observable<Paged<TRow>> {
    return this.http.get<Paged<TRow>>(this.base, {
      params: { sort: query.sort, search: query.search, page: query.page },
    });
  }

  get(id: number): Observable<TDetails> {
    return this.http.get<TDetails>(`${this.base}/${id}`);
  }

  create(body: unknown): Observable<TDetails> {
    return this.http.post<TDetails>(this.base, body);
  }

  update(id: number, body: unknown): Observable<TDetails> {
    return this.http.put<TDetails>(`${this.base}/${id}`, body);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}

@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);

  readonly roles = new Crud<Role, RoleDetails>(this.http, '/api/roles');
  readonly groups = new Crud<Group, GroupDetails>(this.http, '/api/groups');
  readonly users = new Crud<User, UserDetails>(this.http, '/api/users');
  readonly articoli = new Crud<Articolo, Articolo>(this.http, '/api/articoli');

  allRoles(): Observable<Role[]> {
    return this.http.get<Role[]>('/api/roles/all');
  }

  allGroups(): Observable<NamedItem[]> {
    return this.http.get<NamedItem[]>('/api/groups/all');
  }

  register(body: unknown): Observable<LinkResponse> {
    return this.http.post<LinkResponse>('/api/account/register', body);
  }

  confirmEmail(userId: number, code: string): Observable<void> {
    return this.http.post<void>('/api/account/confirm-email', { userId, code });
  }

  forgotPassword(email: string): Observable<LinkResponse> {
    return this.http.post<LinkResponse>('/api/account/forgot-password', { email });
  }

  resetPassword(body: unknown): Observable<void> {
    return this.http.post<void>('/api/account/reset-password', body);
  }

  changePassword(body: unknown): Observable<void> {
    return this.http.post<void>('/api/account/change-password', body);
  }
}

// I messaggi da mostrare all'utente quando una chiamata fallisce.
export function apiErrors(error: unknown): string[] {
  if (error instanceof HttpErrorResponse) {
    const errors = error.error?.errors;
    if (Array.isArray(errors) && errors.length > 0) {
      return errors.map(String);
    }
    switch (error.status) {
      case 0:
        return ['The server cannot be reached.'];
      case 401:
        return ['You must log in.'];
      case 403:
        return ['You do not have the privilege required for this operation.'];
      case 404:
        return ['The item you asked for does not exist.'];
    }
  }
  return ['An error has occurred.'];
}
