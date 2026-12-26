import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Auth } from './auth';
import { Me } from './models';

const MARIO: Me = {
  authenticated: true,
  id: 7,
  email: 'mario.rossi@example.com',
  name: 'Mario',
  surName: 'Rossi',
  groups: ['Redattori'],
  roles: ['Articolo_Create', 'Articolo_Read'],
};

describe('Auth', () => {
  let auth: Auth;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    auth = TestBed.inject(Auth);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('parte senza utente collegato e senza privilegi', () => {
    expect(auth.authenticated()).toBe(false);
    expect(auth.hasAny('Admin', 'Articolo_Read')).toBe(false);
  });

  it('legge dal server l utente collegato e i suoi privilegi', async () => {
    const loading = auth.load();
    http.expectOne('/api/account/me').flush(MARIO);
    await loading;

    expect(auth.authenticated()).toBe(true);
    expect(auth.me().email).toBe('mario.rossi@example.com');
    expect(auth.hasAny('Articolo_Read')).toBe(true);
    expect(auth.hasAny('Admin', 'Articolo_Create')).toBe(true);
    expect(auth.hasAny('Admin')).toBe(false);
    expect(auth.hasAny()).toBe(false);
  });

  it('se il server non risponde l utente risulta non collegato', async () => {
    const first = auth.load();
    http.expectOne('/api/account/me').flush(MARIO);
    await first;

    const second = auth.load();
    http.expectOne('/api/account/me').flush('errore', { status: 500, statusText: 'Server Error' });
    await second;

    expect(auth.authenticated()).toBe(false);
    expect(auth.hasAny('Articolo_Read')).toBe(false);
  });

  it('dopo l accesso rilegge l utente, cosi riceve il nuovo token anti-CSRF', async () => {
    const login = auth.login('mario.rossi@example.com', 'una-password', false);
    const request = http.expectOne('/api/account/login');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ email: 'mario.rossi@example.com', password: 'una-password', rememberMe: false });
    request.flush(null);
    await Promise.resolve();
    http.expectOne('/api/account/me').flush(MARIO);
    await login;

    expect(auth.authenticated()).toBe(true);
  });
});
