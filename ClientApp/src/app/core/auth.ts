import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Me } from './models';

const ANONYMOUS: Me = { authenticated: false, id: 0, email: '', name: null, surName: null, groups: [], roles: [] };

// L'utente collegato e i suoi privilegi. Servono solo a decidere cosa mostrare:
// i controlli veri li fa il server a ogni chiamata.
@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly http = inject(HttpClient);

  readonly me = signal<Me>(ANONYMOUS);
  readonly authenticated = computed(() => this.me().authenticated);

  // Rilegge dal server chi e' l'utente collegato. La stessa chiamata consegna il token anti-CSRF,
  // che cambia con l'utente: per questo va ripetuta dopo l'accesso e dopo l'uscita.
  async load(): Promise<Me> {
    try {
      this.me.set(await firstValueFrom(this.http.get<Me>('/api/account/me')));
    } catch {
      this.me.set(ANONYMOUS);
    }
    return this.me();
  }

  // Vero se l'utente ha almeno uno dei privilegi indicati.
  hasAny(...roles: string[]): boolean {
    const mine = this.me().roles;
    return roles.some((role) => mine.includes(role));
  }

  async login(email: string, password: string, rememberMe: boolean): Promise<void> {
    await firstValueFrom(this.http.post<void>('/api/account/login', { email, password, rememberMe }));
    await this.load();
  }

  async logout(): Promise<void> {
    await firstValueFrom(this.http.post<void>('/api/account/logout', {}));
    await this.load();
  }
}
