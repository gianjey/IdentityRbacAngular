import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Api, apiErrors } from '../../core/api';
import { Auth } from '../../core/auth';
import { ListState } from '../../core/list-state';
import { Articolo } from '../../core/models';
import { routeId, showNotFound } from '../../core/page';
import { Errors, Pager, Search } from '../../shared/widgets';

// Esempio di pagine protette: ogni comando compare solo a chi ha il privilegio corrispondente.
@Component({
  imports: [RouterLink, Errors, Pager, Search],
  template: `
    <h1>Articoli</h1>
    @if (auth.hasAny('Articolo_Create')) {
      <p><a class="btn btn-primary" routerLink="/articoli/new">Create New</a></p>
    }
    <app-search (find)="list.find($event)" />
    <app-errors [errors]="list.errors()" />
    <table class="table table-striped align-middle">
      <thead>
        <tr>
          <th><button type="button" class="btn btn-link p-0 fw-bold" (click)="list.toggleSort('id')">Id</button></th>
          <th><button type="button" class="btn btn-link p-0 fw-bold" (click)="list.toggleSort('titolo')">Titolo</button></th>
          <th>Testo</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        @for (articolo of list.data()?.items; track articolo.id) {
          <tr>
            <td>{{ articolo.id }}</td>
            <td>{{ articolo.titolo }}</td>
            <td>{{ articolo.testo }}</td>
            <td class="elenco-azioni">
              @if (auth.hasAny('Articolo_Edit')) {
                <a class="btn btn-sm btn-outline-primary ms-1" [routerLink]="['/articoli', articolo.id, 'edit']">Edit</a>
              }
              <a class="btn btn-sm btn-outline-secondary ms-1" [routerLink]="['/articoli', articolo.id]">Details</a>
              @if (auth.hasAny('Articolo_Delete')) {
                <a class="btn btn-sm btn-outline-danger ms-1" [routerLink]="['/articoli', articolo.id, 'delete']">Delete</a>
              }
            </td>
          </tr>
        }
      </tbody>
    </table>
    <app-pager [data]="list.data()" (go)="list.load($event)" />
  `,
})
export class ArticoliList {
  private readonly api = inject(Api);
  protected readonly auth = inject(Auth);
  protected readonly list = new ListState<Articolo>((query) => this.api.articoli.list(query));
}

@Component({
  imports: [FormsModule, RouterLink, Errors],
  template: `
    <h1>{{ id === null ? 'Create.' : 'Edit.' }}</h1>
    <h2 class="h5">Articolo</h2>
    <hr />
    @if (ready()) {
      <div class="row">
        <div class="col-md-6">
          <app-errors [errors]="errors()" />
          <form (ngSubmit)="submit()">
            <div class="mb-3">
              <label class="form-label" for="Titolo">Titolo</label>
              <input class="form-control" id="Titolo" name="Titolo" maxlength="50" required [(ngModel)]="model.titolo" />
            </div>
            <div class="mb-3">
              <label class="form-label" for="Testo">Testo</label>
              <textarea class="form-control" id="Testo" name="Testo" rows="4" maxlength="255" required [(ngModel)]="model.testo"></textarea>
            </div>
            <button type="submit" class="btn btn-primary" [disabled]="busy()">{{ id === null ? 'Create' : 'Save' }}</button>
          </form>
        </div>
      </div>
    }
    <p class="mt-3"><a class="btn btn-outline-secondary" routerLink="/articoli">Back to List</a></p>
  `,
})
export class ArticoloEdit {
  private readonly api = inject(Api);
  private readonly router = inject(Router);

  protected readonly id = routeId(inject(ActivatedRoute));
  protected readonly model = { titolo: '', testo: '' };
  protected readonly ready = signal(this.id === null);
  protected readonly errors = signal<string[]>([]);
  protected readonly busy = signal(false);

  constructor() {
    if (this.id !== null) {
      this.api.articoli.get(this.id).subscribe({
        next: (articolo) => {
          this.model.titolo = articolo.titolo;
          this.model.testo = articolo.testo;
          this.ready.set(true);
        },
        error: (error: unknown) => showNotFound(this.router, error),
      });
    }
  }

  protected submit(): void {
    this.busy.set(true);
    (this.id === null ? this.api.articoli.create(this.model) : this.api.articoli.update(this.id, this.model)).subscribe({
      next: () => this.router.navigate(['/articoli']),
      error: (error: unknown) => {
        this.errors.set(apiErrors(error));
        this.busy.set(false);
      },
    });
  }
}

// Dettaglio di un articolo; con "confirmDelete" nei dati della rotta chiede conferma e lo cancella.
@Component({
  imports: [RouterLink, Errors],
  template: `
    <h1>{{ confirmDelete ? 'Delete.' : 'Details.' }}</h1>
    <h2 class="h5">{{ confirmDelete ? 'Are you sure you want to delete this?' : 'Articolo' }}</h2>
    <hr />
    <app-errors [errors]="errors()" />
    @if (articolo(); as a) {
      <dl class="row">
        <dt class="col-sm-3">Titolo</dt>
        <dd class="col-sm-9">{{ a.titolo }}</dd>
        <dt class="col-sm-3">Testo</dt>
        <dd class="col-sm-9">{{ a.testo }}</dd>
      </dl>
      @if (confirmDelete) {
        <button type="button" class="btn btn-danger me-1" [disabled]="busy()" (click)="remove(a.id)">Delete</button>
      } @else if (auth.hasAny('Articolo_Edit')) {
        <a class="btn btn-primary me-1" [routerLink]="['/articoli', a.id, 'edit']">Edit</a>
      }
      <a class="btn btn-outline-secondary" routerLink="/articoli">Back to List</a>
    }
  `,
})
export class ArticoloDetails {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly auth = inject(Auth);

  protected readonly confirmDelete = this.route.snapshot.data['confirmDelete'] === true;
  protected readonly articolo = signal<Articolo | null>(null);
  protected readonly errors = signal<string[]>([]);
  protected readonly busy = signal(false);

  constructor() {
    this.api.articoli.get(routeId(this.route) ?? 0).subscribe({
      next: (articolo) => this.articolo.set(articolo),
      error: (error: unknown) => showNotFound(this.router, error),
    });
  }

  protected remove(id: number): void {
    this.busy.set(true);
    this.api.articoli.remove(id).subscribe({
      next: () => this.router.navigate(['/articoli']),
      error: (error: unknown) => {
        this.errors.set(apiErrors(error));
        this.busy.set(false);
      },
    });
  }
}
