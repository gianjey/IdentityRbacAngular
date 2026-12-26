import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Api, apiErrors } from '../../core/api';
import { ListState } from '../../core/list-state';
import { Group, GroupDetails as GroupDetailsModel, Role } from '../../core/models';
import { routeId, showNotFound } from '../../core/page';
import { Errors, Pager, Search } from '../../shared/widgets';

// Gestione dei gruppi (i ruoli) e dei privilegi che concedono.
@Component({
  imports: [RouterLink, Errors, Pager, Search],
  template: `
    <h1>Groups</h1>
    <p><a class="btn btn-primary" routerLink="/groups/new">Create New</a></p>
    <app-search (find)="list.find($event)" />
    <app-errors [errors]="list.errors()" />
    <table class="table table-striped align-middle">
      <thead>
        <tr>
          <th><button type="button" class="btn btn-link p-0 fw-bold" (click)="list.toggleSort('id')">Id</button></th>
          <th><button type="button" class="btn btn-link p-0 fw-bold" (click)="list.toggleSort('name')">Name</button></th>
          <th><button type="button" class="btn btn-link p-0 fw-bold" (click)="list.toggleSort('description')">Description</button></th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        @for (group of list.data()?.items; track group.id) {
          <tr>
            <td>{{ group.id }}</td>
            <td>{{ group.name }}</td>
            <td>{{ group.description }}</td>
            <td class="elenco-azioni">
              <a class="btn btn-sm btn-outline-primary ms-1" [routerLink]="['/groups', group.id, 'edit']">Edit</a>
              <a class="btn btn-sm btn-outline-secondary ms-1" [routerLink]="['/groups', group.id]">Details</a>
              <a class="btn btn-sm btn-outline-danger ms-1" [routerLink]="['/groups', group.id, 'delete']">Delete</a>
            </td>
          </tr>
        }
      </tbody>
    </table>
    <app-pager [data]="list.data()" (go)="list.load($event)" />
  `,
})
export class GroupsList {
  private readonly api = inject(Api);
  protected readonly list = new ListState<Group>((query) => this.api.groups.list(query));
}

@Component({
  imports: [FormsModule, RouterLink, Errors],
  template: `
    <h1>{{ id === null ? 'Create.' : 'Edit.' }}</h1>
    <h2 class="h5">ApplicationGroup</h2>
    <hr />
    @if (ready()) {
      <div class="row">
        <div class="col-md-6">
          <app-errors [errors]="errors()" />
          <form (ngSubmit)="submit()">
            <div class="mb-3">
              <label class="form-label" for="Name">Name</label>
              <input class="form-control" id="Name" name="Name" required [(ngModel)]="name" />
            </div>
            <div class="mb-3">
              <label class="form-label" for="Description">Description</label>
              <input class="form-control" id="Description" name="Description" [(ngModel)]="description" />
            </div>
            <fieldset class="mb-3">
              <legend class="form-label fs-6 fw-bold">Permissions</legend>
              @for (role of allRoles; track role.id) {
                <div class="form-check">
                  <input class="form-check-input" type="checkbox" [id]="'role' + role.id" [checked]="selected.has(role.name)"
                         (change)="toggle(role.name)" />
                  <label class="form-check-label" [for]="'role' + role.id">{{ role.name }}</label>
                </div>
              }
            </fieldset>
            <button type="submit" class="btn btn-primary" [disabled]="busy()">{{ id === null ? 'Create' : 'Save' }}</button>
          </form>
        </div>
      </div>
    }
    <p class="mt-3"><a class="btn btn-outline-secondary" routerLink="/groups">Back to List</a></p>
  `,
})
export class GroupEdit {
  private readonly api = inject(Api);
  private readonly router = inject(Router);

  protected readonly id = routeId(inject(ActivatedRoute));
  protected name = '';
  protected description = '';
  protected allRoles: Role[] = [];
  // Nomi dei privilegi spuntati
  protected readonly selected = new Set<string>();
  protected readonly ready = signal(false);
  protected readonly errors = signal<string[]>([]);
  protected readonly busy = signal(false);

  constructor() {
    this.api.allRoles().subscribe((roles) => {
      this.allRoles = roles;
      if (this.id === null) {
        this.ready.set(true);
        return;
      }
      this.api.groups.get(this.id).subscribe({
        next: (group) => {
          this.name = group.name;
          this.description = group.description ?? '';
          group.roles.forEach((role) => this.selected.add(role));
          this.ready.set(true);
        },
        error: (error: unknown) => showNotFound(this.router, error),
      });
    });
  }

  protected toggle(role: string): void {
    if (!this.selected.delete(role)) {
      this.selected.add(role);
    }
  }

  protected submit(): void {
    this.busy.set(true);
    const body = { name: this.name, description: this.description, roles: [...this.selected] };
    (this.id === null ? this.api.groups.create(body) : this.api.groups.update(this.id, body)).subscribe({
      next: () => this.router.navigate(['/groups']),
      error: (error: unknown) => {
        this.errors.set(apiErrors(error));
        this.busy.set(false);
      },
    });
  }
}

// Dettaglio di un gruppo; con "confirmDelete" nei dati della rotta chiede conferma e lo cancella.
@Component({
  imports: [RouterLink, Errors],
  template: `
    <h1>{{ confirmDelete ? 'Delete.' : 'Details.' }}</h1>
    @if (confirmDelete) {
      <h2 class="h5">Are you sure you want to delete this Group?</h2>
      <p>The users of this group will lose the privileges it grants.</p>
    } @else {
      <h2 class="h5">ApplicationGroup</h2>
    }
    <hr />
    <app-errors [errors]="errors()" />
    @if (group(); as g) {
      <dl class="row">
        <dt class="col-sm-3">Name</dt>
        <dd class="col-sm-9">{{ g.name }}</dd>
        <dt class="col-sm-3">Description</dt>
        <dd class="col-sm-9">{{ g.description }}</dd>
        <dt class="col-sm-3">Permissions</dt>
        <dd class="col-sm-9">
          @for (role of g.roles; track role) {
            <span class="badge text-bg-secondary me-1">{{ role }}</span>
          } @empty {
            <span class="text-secondary">No permissions in this group.</span>
          }
        </dd>
        <dt class="col-sm-3">Users</dt>
        <dd class="col-sm-9">
          @for (user of g.users; track user.id) {
            <div>{{ user.email }}</div>
          } @empty {
            <span class="text-secondary">No users in this group.</span>
          }
        </dd>
      </dl>
      @if (confirmDelete) {
        <button type="button" class="btn btn-danger me-1" [disabled]="busy()" (click)="remove(g.id)">Delete</button>
      } @else {
        <a class="btn btn-primary me-1" [routerLink]="['/groups', g.id, 'edit']">Edit</a>
      }
      <a class="btn btn-outline-secondary" routerLink="/groups">Back to List</a>
    }
  `,
})
export class GroupDetails {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly confirmDelete = this.route.snapshot.data['confirmDelete'] === true;
  protected readonly group = signal<GroupDetailsModel | null>(null);
  protected readonly errors = signal<string[]>([]);
  protected readonly busy = signal(false);

  constructor() {
    this.api.groups.get(routeId(this.route) ?? 0).subscribe({
      next: (group) => this.group.set(group),
      error: (error: unknown) => showNotFound(this.router, error),
    });
  }

  protected remove(id: number): void {
    this.busy.set(true);
    this.api.groups.remove(id).subscribe({
      next: () => this.router.navigate(['/groups']),
      error: (error: unknown) => {
        this.errors.set(apiErrors(error));
        this.busy.set(false);
      },
    });
  }
}
