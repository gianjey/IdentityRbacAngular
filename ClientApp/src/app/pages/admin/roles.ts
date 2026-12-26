import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Api, apiErrors } from '../../core/api';
import { ListState } from '../../core/list-state';
import { Role, RoleDetails as RoleDetailsModel } from '../../core/models';
import { routeId, showNotFound } from '../../core/page';
import { Errors, Pager, Search } from '../../shared/widgets';

// Gestione dei privilegi (i "role" di Identity).
@Component({
  imports: [RouterLink, Errors, Pager, Search],
  template: `
    <h1>Roles</h1>
    <p><a class="btn btn-primary" routerLink="/roles/new">Create New</a></p>
    <app-search (find)="list.find($event)" />
    <app-errors [errors]="list.errors()" />
    <table class="table table-striped align-middle">
      <thead>
        <tr>
          <th><button type="button" class="btn btn-link p-0 fw-bold" (click)="list.toggleSort('id')">Id</button></th>
          <th><button type="button" class="btn btn-link p-0 fw-bold" (click)="list.toggleSort('name')">Name</button></th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        @for (role of list.data()?.items; track role.id) {
          <tr>
            <td>{{ role.id }}</td>
            <td>{{ role.name }}</td>
            <td class="elenco-azioni">
              <a class="btn btn-sm btn-outline-primary ms-1" [routerLink]="['/roles', role.id, 'edit']">Edit</a>
              <a class="btn btn-sm btn-outline-secondary ms-1" [routerLink]="['/roles', role.id]">Details</a>
              <a class="btn btn-sm btn-outline-danger ms-1" [routerLink]="['/roles', role.id, 'delete']">Delete</a>
            </td>
          </tr>
        }
      </tbody>
    </table>
    <app-pager [data]="list.data()" (go)="list.load($event)" />
  `,
})
export class RolesList {
  private readonly api = inject(Api);
  protected readonly list = new ListState<Role>((query) => this.api.roles.list(query));
}

@Component({
  imports: [FormsModule, RouterLink, Errors],
  template: `
    <h1>{{ id === null ? 'Create.' : 'Edit.' }}</h1>
    <h2 class="h5">Role</h2>
    <hr />
    @if (ready()) {
      <div class="row">
        <div class="col-md-6">
          <app-errors [errors]="errors()" />
          <form (ngSubmit)="submit()">
            <div class="mb-3">
              <label class="form-label" for="Name">Role name</label>
              <input class="form-control" id="Name" name="Name" required [(ngModel)]="name" />
            </div>
            <button type="submit" class="btn btn-primary" [disabled]="busy()">{{ id === null ? 'Create' : 'Save' }}</button>
          </form>
        </div>
      </div>
    }
    <p class="mt-3"><a class="btn btn-outline-secondary" routerLink="/roles">Back to List</a></p>
  `,
})
export class RoleEdit {
  private readonly api = inject(Api);
  private readonly router = inject(Router);

  protected readonly id = routeId(inject(ActivatedRoute));
  protected name = '';
  protected readonly ready = signal(this.id === null);
  protected readonly errors = signal<string[]>([]);
  protected readonly busy = signal(false);

  constructor() {
    if (this.id !== null) {
      this.api.roles.get(this.id).subscribe({
        next: (role) => {
          this.name = role.name;
          this.ready.set(true);
        },
        error: (error: unknown) => showNotFound(this.router, error),
      });
    }
  }

  protected submit(): void {
    this.busy.set(true);
    const body = { name: this.name };
    (this.id === null ? this.api.roles.create(body) : this.api.roles.update(this.id, body)).subscribe({
      next: () => this.router.navigate(['/roles']),
      error: (error: unknown) => {
        this.errors.set(apiErrors(error));
        this.busy.set(false);
      },
    });
  }
}

// Dettaglio di un privilegio; con "confirmDelete" nei dati della rotta chiede conferma e lo cancella.
@Component({
  imports: [RouterLink, Errors],
  template: `
    <h1>{{ confirmDelete ? 'Delete.' : 'Details.' }}</h1>
    @if (confirmDelete) {
      <h2 class="h5">Are you sure you want to delete this Role?</h2>
      <p>Deleting this Role will remove it from all the groups and users that have it.</p>
    } @else {
      <h2 class="h5">Role</h2>
    }
    <hr />
    <app-errors [errors]="errors()" />
    @if (role(); as r) {
      <dl class="row">
        <dt class="col-sm-3">Name</dt>
        <dd class="col-sm-9">{{ r.name }}</dd>
        <dt class="col-sm-3">Users in this role</dt>
        <dd class="col-sm-9">
          @for (user of r.users; track user.id) {
            <div>{{ user.email }}</div>
          } @empty {
            <span class="text-secondary">No users in this role.</span>
          }
        </dd>
      </dl>
      @if (confirmDelete) {
        <button type="button" class="btn btn-danger me-1" [disabled]="busy()" (click)="remove(r.id)">Delete</button>
      } @else {
        <a class="btn btn-primary me-1" [routerLink]="['/roles', r.id, 'edit']">Edit</a>
      }
      <a class="btn btn-outline-secondary" routerLink="/roles">Back to List</a>
    }
  `,
})
export class RoleDetails {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly confirmDelete = this.route.snapshot.data['confirmDelete'] === true;
  protected readonly role = signal<RoleDetailsModel | null>(null);
  protected readonly errors = signal<string[]>([]);
  protected readonly busy = signal(false);

  constructor() {
    this.api.roles.get(routeId(this.route) ?? 0).subscribe({
      next: (role) => this.role.set(role),
      error: (error: unknown) => showNotFound(this.router, error),
    });
  }

  protected remove(id: number): void {
    this.busy.set(true);
    this.api.roles.remove(id).subscribe({
      next: () => this.router.navigate(['/roles']),
      error: (error: unknown) => {
        this.errors.set(apiErrors(error));
        this.busy.set(false);
      },
    });
  }
}
