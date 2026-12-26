import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Auth } from './core/auth';

@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  protected readonly auth = inject(Auth);
  private readonly router = inject(Router);

  // Menu aperto o chiuso sugli schermi stretti
  protected readonly menuOpen = signal(false);
  protected readonly year = new Date().getFullYear();

  protected async logOff(): Promise<void> {
    await this.auth.logout();
    this.menuOpen.set(false);
    await this.router.navigate(['/']);
  }
}
