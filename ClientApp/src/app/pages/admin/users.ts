import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Api, apiErrors } from '../../core/api';
import { ListState } from '../../core/list-state';
import { NamedItem, User, UserDetails as UserDetailsModel } from '../../core/models';
import { routeId, showNotFound } from '../../core/page';
import { Errors, Pager, Search } from '../../shared/widgets';

// Gestione degli utenti e dei gruppi a cui appartengono.
@Component({
  imports: [RouterLink, Errors, Pager, Search],
  template: `
    <h1>Users</h1>
    <p><a class="btn btn-primary" routerLink="/users/new">Create New</a></p>
    <app-search (find)="list.find($event)" />
    <app-errors [errors]="list.errors()" />
    <table class="table table-striped align-middle">
      <thead>
        <tr>
          <th><button type="button" class="btn btn-link p-0 fw-bold" (click)="list.toggleSort('id')">Id</button></th>
          <th><button type="button" class="btn btn-link p-0 fw-bold" (click)="list.toggleSort('email')">UserName</button></th>
          <th><button type="button" class="btn btn-link p-0 fw-bold" (click)="list.toggleSort('name')">Name</button></th>
          <th><button type="button" class="btn btn-link p-0 fw-bold" (click)="list.toggleSort('surname')">SurName</button></th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        @for (user of list.data()?.items; track user.id) {
          <tr>
            <td>{{ user.id }}</td>
            <td>{{ user.email }}</td>
            <td>{{ user.name }}</td>
            <td>{{ user.surName }}</td>
            <td class="elenco-azioni">
              <a class="btn btn-sm btn-outline-primary ms-1" [routerLink]="['/users', user.id, 'edit']">Edit</a>
              <a class="btn btn-sm btn-outline-secondary ms-1" [routerLink]="['/users', user.id]">Details</a>
              <a class="btn btn-sm btn-outline-danger ms-1" [routerLink]="['/users', user.id, 'delete']">Delete</a>
            </td>
          </tr>
        }
      </tbody>
    </table>
    <app-pager [data]="list.data()" (go)="list.load($event)" />
  `,
})
export class UsersList {
  private readonly api = inject(Api);
  protected readonly list = new ListState<User>((query) => this.api.users.list(query));
}

@Component({
  imports: [FormsModule, RouterLink, Errors],
  template: `
    <h1>{{ id === null ? 'Create.' : 'Edit.' }}</h1>
    <h2 class="h5">{{ id === null ? 'Create a new account.' : 'User' }}</h2>
    <hr />
    @if (ready()) {
      <div class="row">
        <div class="col-md-6">
          <app-errors [errors]="errors()" />
          <form (ngSubmit)="submit()">
            <div class="mb-3">
              <label class="form-label" for="Email">Email</label>
              <input class="form-control" id="Email" name="Email" type="email" autocomplete="off" required [(ngModel)]="model.email" />
            </div>
            <div class="mb-3">
              <label class="form-label" for="Name">Name</label>
              <input class="form-control" id="Name" name="Name" [(ngModel)]="model.name" />
            </div>
            <div class="mb-3">
              <label class="form-label" for="SurName">SurName</label>
              <input class="form-control" id="SurName" name="SurName" [(ngModel)]="model.surName" />
            </div>
            @if (id === null) {
              <div class="mb-3">
                <label class="form-label" for="Password">Password</label>
                <input class="form-control" id="Password" name="Password" type="password" autocomplete="new-password" required [(ngModel)]="model.password" />
              </div>
              <div class="mb-3">
                <label class="form-label" for="ConfirmPassword">Confirm password</label>
                <input class="form-control" id="ConfirmPassword" name="ConfirmPassword" type="password" autocomplete="new-password" required [(ngModel)]="model.confirmPassword" />
              </div>
            }
            <fieldset class="mb-3">
              <legend class="form-label fs-6 fw-bold">{{ id === null ? 'Select User Groups' : 'This User belongs to the following Groups' }}</legend>
              @for (group of allGroups; track group.id) {
                <div class="form-check">
                  <input class="form-check-input" type="checkbox" [id]="'group' + group.id" [checked]="selected.has(group.id)"
                         (change)="toggle(group.id)" />
                  <label class="form-check-label" [for]="'group' + group.id">{{ group.name }}</label>
                </div>
              }
            </fieldset>
            <button type="submit" class="btn btn-primary" [disabled]="busy()">{{ id === null ? 'Create' : 'Save' }}</button>
          </form>
        </div>
      </div>
    }
    <p class="mt-3"><a class="btn btn-outline-secondary" routerLink="/users">Back to List</a></p>
  `,
})
export class UserEdit {
  private readonly api = inject(Api);
  private readonly router = inject(Router);

  protected readonly id = routeId(inject(ActivatedRoute));
  protected readonly model = { email: '', name: '', surName: '', password: '', confirmPassword: '' };
  protected allGroups: NamedItem[] = [];
  // Id dei gruppi spuntati
  protected readonly selected = new Set<number>();
  protected readonly ready = signal(false);
  protected readonly errors = signal<string[]>([]);
  protected readonly busy = signal(false);

  constructor() {
    this.api.allGroups().subscribe((groups) => {
      this.allGroups = groups;
      if (this.id === null) {
        this.ready.set(true);
        return;
      }
      this.api.users.get(this.id).subscribe({
        next: (user) => {
          this.model.email = user.email;
          this.model.name = user.name ?? '';
          this.model.surName = user.surName ?? '';
          user.groups.forEach((group) => this.selected.add(group.id));
          this.ready.set(true);
        },
        error: (error: unknown) => showNotFound(this.router, error),
      });
    });
  }

  protected toggle(groupId: number): void {
    if (!this.selected.delete(groupId)) {
      this.selected.add(groupId);
    }
  }

  protected submit(): void {
    this.busy.set(true);
    const groupIds = [...this.selected];
    const request =
      this.id === null
        ? this.api.users.create({ ...this.model, groupIds })
        : this.api.users.update(this.id, { email: this.model.email, name: this.model.name, surName: this.model.surName, groupIds });
    request.subscribe({
      next: () => this.router.navigate(['/users']),
      error: (error: unknown) => {
        this.errors.set(apiErrors(error));
        this.busy.set(false);
      },
    });
  }
}

// Dettaglio di un utente; con "confirmDelete" nei dati della rotta chiede conferma e lo cancella.
@Component({
  imports: [RouterLink, Errors],
  template: `
    <h1>{{ confirmDelete ? 'Delete.' : 'Details.' }}</h1>
    @if (confirmDelete) {
      <h2 class="h5">Are you sure you want to delete this User?</h2>
    } @else {
      <h2 class="h5">User</h2>
    }
    <hr />
    <app-errors [errors]="errors()" />
    @if (user(); as u) {
      <dl class="row">
        <dt class="col-sm-3">UserName</dt>
        <dd class="col-sm-9">{{ u.email }}</dd>
        <dt class="col-sm-3">Name</dt>
        <dd class="col-sm-9">{{ u.name }}</dd>
        <dt class="col-sm-3">SurName</dt>
        <dd class="col-sm-9">{{ u.surName }}</dd>
        <dt class="col-sm-3">Groups</dt>
        <dd class="col-sm-9">
          @for (group of u.groups; track group.id) {
            <span class="badge text-bg-primary me-1">{{ group.name }}</span>
          } @empty {
            <span class="text-secondary">No Groups found for this user.</span>
          }
        </dd>
      </dl>
      @if (confirmDelete) {
        <button type="button" class="btn btn-danger me-1" [disabled]="busy()" (click)="remove(u.id)">Delete</button>
      } @else {
        <a class="btn btn-primary me-1" [routerLink]="['/users', u.id, 'edit']">Edit</a>
        <a class="btn btn-outline-secondary me-1" routerLink="/account/forgot-password" [queryParams]="{ email: u.email }">Reset password</a>
      }
      <a class="btn btn-outline-secondary" routerLink="/users">Back to List</a>
    }
  `,
})
export class UserDetails {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly confirmDelete = this.route.snapshot.data['confirmDelete'] === true;
  protected readonly user = signal<UserDetailsModel | null>(null);
  protected readonly errors = signal<string[]>([]);
  protected readonly busy = signal(false);

  constructor() {
    this.api.users.get(routeId(this.route) ?? 0).subscribe({
      next: (user) => this.user.set(user),
      error: (error: unknown) => showNotFound(this.router, error),
    });
  }

  protected remove(id: number): void {
    this.busy.set(true);
    this.api.users.remove(id).subscribe({
      next: () => this.router.navigate(['/users']),
      error: (error: unknown) => {
        this.errors.set(apiErrors(error));
        this.busy.set(false);
      },
    });
  }
}
