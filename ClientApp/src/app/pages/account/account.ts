import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Api, apiErrors } from '../../core/api';
import { Auth } from '../../core/auth';
import { Errors } from '../../shared/widgets';

@Component({
  imports: [FormsModule, RouterLink, Errors],
  template: `
    <h1>Log in.</h1>
    <div class="row">
      <div class="col-md-6">
        <h2 class="h5">Use a local account to log in.</h2>
        <hr />
        <app-errors [errors]="errors()" />
        <form (ngSubmit)="submit()">
          <div class="mb-3">
            <label class="form-label" for="Email">Email</label>
            <input class="form-control" id="Email" name="Email" type="email" autocomplete="username" required [(ngModel)]="email" />
          </div>
          <div class="mb-3">
            <label class="form-label" for="Password">Password</label>
            <input class="form-control" id="Password" name="Password" type="password" autocomplete="current-password" required [(ngModel)]="password" />
          </div>
          <div class="form-check mb-3">
            <input class="form-check-input" id="RememberMe" name="RememberMe" type="checkbox" [(ngModel)]="rememberMe" />
            <label class="form-check-label" for="RememberMe">Remember me?</label>
          </div>
          <button type="submit" class="btn btn-primary" [disabled]="busy()">Log in</button>
        </form>
        <p class="mt-3"><a routerLink="/account/register">Register as a new user</a></p>
        <p><a routerLink="/account/forgot-password">Forgot your password?</a></p>
      </div>
    </div>
  `,
})
export class Login {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected email = '';
  protected password = '';
  protected rememberMe = false;
  protected readonly errors = signal<string[]>([]);
  protected readonly busy = signal(false);

  protected async submit(): Promise<void> {
    this.busy.set(true);
    try {
      await this.auth.login(this.email, this.password, this.rememberMe);
      // Dopo l'accesso si torna alla pagina richiesta, solo se e' un indirizzo di questo sito
      const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') ?? '/';
      await this.router.navigateByUrl(returnUrl.startsWith('/') && !returnUrl.startsWith('//') ? returnUrl : '/');
    } catch (error) {
      this.errors.set(apiErrors(error));
    } finally {
      this.busy.set(false);
    }
  }
}

@Component({
  imports: [FormsModule, Errors],
  template: `
    @if (done()) {
      <h1>Check your email.</h1>
      <p class="lead">Please check your email and confirm your account: you must be confirmed before you can reset your password.</p>
      @if (link(); as url) {
        <p class="alert alert-warning">
          DEMO: no mail server is configured, so the link is shown here instead of being sent:
          <a [href]="url">confirm the account</a>
        </p>
      }
    } @else {
      <h1>Register.</h1>
      <div class="row">
        <div class="col-md-6">
          <h2 class="h5">Create a new account.</h2>
          <hr />
          <app-errors [errors]="errors()" />
          <form (ngSubmit)="submit()">
            <div class="mb-3">
              <label class="form-label" for="Email">Email</label>
              <input class="form-control" id="Email" name="Email" type="email" autocomplete="username" required [(ngModel)]="model.email" />
            </div>
            <div class="mb-3">
              <label class="form-label" for="Name">Name</label>
              <input class="form-control" id="Name" name="Name" [(ngModel)]="model.name" />
            </div>
            <div class="mb-3">
              <label class="form-label" for="SurName">SurName</label>
              <input class="form-control" id="SurName" name="SurName" [(ngModel)]="model.surName" />
            </div>
            <div class="mb-3">
              <label class="form-label" for="Password">Password</label>
              <input class="form-control" id="Password" name="Password" type="password" autocomplete="new-password" required [(ngModel)]="model.password" />
            </div>
            <div class="mb-3">
              <label class="form-label" for="ConfirmPassword">Confirm password</label>
              <input class="form-control" id="ConfirmPassword" name="ConfirmPassword" type="password" autocomplete="new-password" required [(ngModel)]="model.confirmPassword" />
            </div>
            <button type="submit" class="btn btn-primary" [disabled]="busy()">Register</button>
          </form>
        </div>
      </div>
    }
  `,
})
export class Register {
  private readonly api = inject(Api);

  protected readonly model = { email: '', name: '', surName: '', password: '', confirmPassword: '' };
  protected readonly errors = signal<string[]>([]);
  protected readonly busy = signal(false);
  protected readonly done = signal(false);
  protected readonly link = signal<string | null>(null);

  protected submit(): void {
    this.busy.set(true);
    this.api.register(this.model).subscribe({
      next: (response) => {
        this.link.set(response.link);
        this.done.set(true);
      },
      error: (error: unknown) => {
        this.errors.set(apiErrors(error));
        this.busy.set(false);
      },
    });
  }
}

@Component({
  imports: [RouterLink],
  template: `
    @switch (state()) {
      @case ('ok') {
        <h1>Confirm Email.</h1>
        <p class="lead">Thank you for confirming your email. Please <a routerLink="/account/login">click here to log in</a>.</p>
      }
      @case ('error') {
        <h1 class="text-danger">Error.</h1>
        <p class="lead">The confirmation link is not valid.</p>
      }
    }
  `,
})
export class ConfirmEmail {
  protected readonly state = signal<'wait' | 'ok' | 'error'>('wait');

  constructor() {
    const params = inject(ActivatedRoute).snapshot.queryParamMap;
    const userId = Number(params.get('userId'));
    const code = params.get('code') ?? '';
    if (!Number.isInteger(userId) || userId <= 0 || !code) {
      this.state.set('error');
      return;
    }
    inject(Api).confirmEmail(userId, code).subscribe({
      next: () => this.state.set('ok'),
      error: () => this.state.set('error'),
    });
  }
}

@Component({
  imports: [FormsModule, Errors],
  template: `
    @if (done()) {
      <h1>Forgot Password Confirmation.</h1>
      <p class="lead">Please check your email to reset your password.</p>
      @if (link(); as url) {
        <p class="alert alert-warning">
          DEMO: no mail server is configured, so the link is shown here instead of being sent:
          <a [href]="url">reset the password</a>
        </p>
      }
    } @else {
      <h1>Forgot your password?</h1>
      <div class="row">
        <div class="col-md-6">
          <h2 class="h5">Enter your email.</h2>
          <hr />
          <app-errors [errors]="errors()" />
          <form (ngSubmit)="submit()">
            <div class="mb-3">
              <label class="form-label" for="Email">Email</label>
              <input class="form-control" id="Email" name="Email" type="email" required [(ngModel)]="email" />
            </div>
            <button type="submit" class="btn btn-primary" [disabled]="busy()">Email Link</button>
          </form>
        </div>
      </div>
    }
  `,
})
export class ForgotPassword {
  private readonly api = inject(Api);

  // L'amministratore arriva qui dalla pagina di un utente, con l'email gia' compilata
  protected email = inject(ActivatedRoute).snapshot.queryParamMap.get('email') ?? '';
  protected readonly errors = signal<string[]>([]);
  protected readonly busy = signal(false);
  protected readonly done = signal(false);
  protected readonly link = signal<string | null>(null);

  protected submit(): void {
    this.busy.set(true);
    this.api.forgotPassword(this.email).subscribe({
      next: (response) => {
        this.link.set(response.link);
        this.done.set(true);
      },
      error: (error: unknown) => {
        this.errors.set(apiErrors(error));
        this.busy.set(false);
      },
    });
  }
}

@Component({
  imports: [FormsModule, RouterLink, Errors],
  template: `
    @if (done()) {
      <h1>Reset password confirmation.</h1>
      <p class="lead">Your password has been reset. Please <a routerLink="/account/login">click here to log in</a>.</p>
    } @else if (!model.code) {
      <h1 class="text-danger">Error.</h1>
      <p class="lead">The reset link is not valid.</p>
    } @else {
      <h1>Reset password.</h1>
      <div class="row">
        <div class="col-md-6">
          <h2 class="h5">Reset your password.</h2>
          <hr />
          <app-errors [errors]="errors()" />
          <form (ngSubmit)="submit()">
            <div class="mb-3">
              <label class="form-label" for="Email">Email</label>
              <input class="form-control" id="Email" name="Email" type="email" autocomplete="username" required [(ngModel)]="model.email" />
            </div>
            <div class="mb-3">
              <label class="form-label" for="Password">Password</label>
              <input class="form-control" id="Password" name="Password" type="password" autocomplete="new-password" required [(ngModel)]="model.password" />
            </div>
            <div class="mb-3">
              <label class="form-label" for="ConfirmPassword">Confirm password</label>
              <input class="form-control" id="ConfirmPassword" name="ConfirmPassword" type="password" autocomplete="new-password" required [(ngModel)]="model.confirmPassword" />
            </div>
            <button type="submit" class="btn btn-primary" [disabled]="busy()">Reset</button>
          </form>
        </div>
      </div>
    }
  `,
})
export class ResetPassword {
  private readonly api = inject(Api);

  protected readonly model = {
    email: '',
    password: '',
    confirmPassword: '',
    code: inject(ActivatedRoute).snapshot.queryParamMap.get('code') ?? '',
  };
  protected readonly errors = signal<string[]>([]);
  protected readonly busy = signal(false);
  protected readonly done = signal(false);

  protected submit(): void {
    this.busy.set(true);
    this.api.resetPassword(this.model).subscribe({
      next: () => this.done.set(true),
      error: (error: unknown) => {
        this.errors.set(apiErrors(error));
        this.busy.set(false);
      },
    });
  }
}

// Profilo dell'utente collegato: i suoi gruppi e i privilegi che ne derivano.
@Component({
  imports: [RouterLink],
  template: `
    <h1>Manage.</h1>
    @if (changed) {
      <p class="alert alert-success">Your password has been changed.</p>
    }
    <h2 class="h5">Your account</h2>
    <hr />
    <dl class="row">
      <dt class="col-sm-3">Email</dt>
      <dd class="col-sm-9">{{ auth.me().email }}</dd>
      <dt class="col-sm-3">Name</dt>
      <dd class="col-sm-9">{{ auth.me().name }} {{ auth.me().surName }}</dd>
      <dt class="col-sm-3">Password</dt>
      <dd class="col-sm-9"><a routerLink="/manage/change-password">Change your password</a></dd>
      <dt class="col-sm-3">Groups</dt>
      <dd class="col-sm-9">
        @for (group of auth.me().groups; track group) {
          <span class="badge text-bg-primary me-1">{{ group }}</span>
        } @empty {
          <span class="text-secondary">None</span>
        }
      </dd>
      <dt class="col-sm-3">Privileges</dt>
      <dd class="col-sm-9">
        @for (role of auth.me().roles; track role) {
          <span class="badge text-bg-secondary me-1">{{ role }}</span>
        } @empty {
          <span class="text-secondary">None</span>
        }
      </dd>
    </dl>
  `,
})
export class Manage {
  protected readonly auth = inject(Auth);
  protected readonly changed = inject(ActivatedRoute).snapshot.queryParamMap.has('changed');
}

@Component({
  imports: [FormsModule, RouterLink, Errors],
  template: `
    <h1>Change Password.</h1>
    <div class="row">
      <div class="col-md-6">
        <h2 class="h5">Change Password Form</h2>
        <hr />
        <app-errors [errors]="errors()" />
        <form (ngSubmit)="submit()">
          <div class="mb-3">
            <label class="form-label" for="OldPassword">Current password</label>
            <input class="form-control" id="OldPassword" name="OldPassword" type="password" autocomplete="current-password" required [(ngModel)]="model.oldPassword" />
          </div>
          <div class="mb-3">
            <label class="form-label" for="NewPassword">New password</label>
            <input class="form-control" id="NewPassword" name="NewPassword" type="password" autocomplete="new-password" required [(ngModel)]="model.newPassword" />
          </div>
          <div class="mb-3">
            <label class="form-label" for="ConfirmPassword">Confirm new password</label>
            <input class="form-control" id="ConfirmPassword" name="ConfirmPassword" type="password" autocomplete="new-password" required [(ngModel)]="model.confirmPassword" />
          </div>
          <button type="submit" class="btn btn-primary" [disabled]="busy()">Change password</button>
        </form>
        <p class="mt-3"><a class="btn btn-outline-secondary" routerLink="/manage">Back to your account</a></p>
      </div>
    </div>
  `,
})
export class ChangePassword {
  private readonly api = inject(Api);
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  protected readonly model = { oldPassword: '', newPassword: '', confirmPassword: '' };
  protected readonly errors = signal<string[]>([]);
  protected readonly busy = signal(false);

  protected submit(): void {
    this.busy.set(true);
    this.api.changePassword(this.model).subscribe({
      next: async () => {
        // Il cookie di accesso e' stato rinnovato: si rilegge anche il token anti-CSRF
        await this.auth.load();
        await this.router.navigate(['/manage'], { queryParams: { changed: 1 } });
      },
      error: (error: unknown) => {
        this.errors.set(apiErrors(error));
        this.busy.set(false);
      },
    });
  }
}
