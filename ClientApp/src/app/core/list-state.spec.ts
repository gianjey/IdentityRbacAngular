import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { ListState } from './list-state';
import { ListQuery, Paged } from './models';

function page(query: ListQuery): Paged<string> {
  return { items: ['a', 'b'], total: 12, page: query.page, pageSize: 5, pageCount: 3 };
}

describe('ListState', () => {
  it('carica subito la prima pagina', () => {
    const queries: ListQuery[] = [];
    const list = new ListState<string>((query) => {
      queries.push(query);
      return of(page(query));
    });

    expect(queries).toEqual([{ sort: '', search: '', page: 1 }]);
    expect(list.data()?.items).toEqual(['a', 'b']);
  });

  it('un clic ordina per la colonna, il secondo inverte, e la pagina resta la stessa', () => {
    const queries: ListQuery[] = [];
    const list = new ListState<string>((query) => {
      queries.push(query);
      return of(page(query));
    });
    list.load(2);

    list.toggleSort('name');
    expect(queries.at(-1)).toEqual({ sort: 'name', search: '', page: 2 });
    list.toggleSort('name');
    expect(queries.at(-1)).toEqual({ sort: 'name_desc', search: '', page: 2 });
    list.toggleSort('id');
    expect(queries.at(-1)).toEqual({ sort: 'id', search: '', page: 2 });
  });

  it('una nuova ricerca riparte dalla prima pagina', () => {
    const queries: ListQuery[] = [];
    const list = new ListState<string>((query) => {
      queries.push(query);
      return of(page(query));
    });
    list.load(3);

    list.find('  rossi ');
    expect(queries.at(-1)).toEqual({ sort: '', search: 'rossi', page: 1 });
  });

  it('se il server rifiuta la richiesta mostra il messaggio', () => {
    const list = new ListState<string>(() => throwError(() => new HttpErrorResponse({ status: 403 })));

    expect(list.data()).toBeNull();
    expect(list.errors()).toEqual(['You do not have the privilege required for this operation.']);
  });
});
