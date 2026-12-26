import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Paged } from '../core/models';

// Elenco dei messaggi di errore sopra un form.
@Component({
  selector: 'app-errors',
  template: `
    @if (errors().length > 0) {
      <div class="alert alert-danger validation-summary-errors" role="alert">
        <ul class="mb-0">
          @for (error of errors(); track $index) {
            <li>{{ error }}</li>
          }
        </ul>
      </div>
    }
  `,
})
export class Errors {
  readonly errors = input<string[]>([]);
}

// Casella di ricerca degli elenchi.
@Component({
  selector: 'app-search',
  imports: [FormsModule],
  template: `
    <form class="row row-cols-auto g-2 align-items-center my-3" (ngSubmit)="find.emit(text)">
      <div class="col"><label class="col-form-label" for="search">Find by name:</label></div>
      <div class="col"><input class="form-control" id="search" name="search" [(ngModel)]="text" /></div>
      <div class="col"><button type="submit" class="btn btn-outline-secondary">Search</button></div>
    </form>
  `,
})
export class Search {
  readonly find = output<string>();
  protected text = '';
}

// Numeri di pagina sotto un elenco.
@Component({
  selector: 'app-pager',
  template: `
    @if (data(); as d) {
      <p class="text-secondary">Page {{ d.page }} of {{ d.pageCount }}</p>
      @if (d.pageCount > 1) {
        <nav aria-label="Pages">
          <ul class="pagination">
            <li class="page-item" [class.disabled]="d.page <= 1">
              <button type="button" class="page-link" (click)="go.emit(d.page - 1)" [disabled]="d.page <= 1">&laquo;</button>
            </li>
            @for (n of pages(d.pageCount); track n) {
              <li class="page-item" [class.active]="n === d.page">
                <button type="button" class="page-link" (click)="go.emit(n)">{{ n }}</button>
              </li>
            }
            <li class="page-item" [class.disabled]="d.page >= d.pageCount">
              <button type="button" class="page-link" (click)="go.emit(d.page + 1)" [disabled]="d.page >= d.pageCount">&raquo;</button>
            </li>
          </ul>
        </nav>
      }
    }
  `,
})
export class Pager {
  readonly data = input<Paged<unknown> | null>(null);
  readonly go = output<number>();

  protected pages(count: number): number[] {
    return Array.from({ length: count }, (_, i) => i + 1);
  }
}
