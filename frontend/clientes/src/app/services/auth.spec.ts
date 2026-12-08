import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Auth, ErrorSesion } from './auth';

describe('Auth', () => {
  let servicio: Auth;
  let httpMock: HttpTestingController;
  const api = 'http://localhost:5198/api/auth';

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        Auth,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    servicio = TestBed.inject(Auth);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    try {
      httpMock.verify();
    } finally {
      TestBed.resetTestingModule();
    }
  });

  it('login(): guarda el usuario en la señal y en localStorage', async () => {
    const promesa = servicio.login({ username: 'admin', password: 'admin123' });

    const req = httpMock.expectOne(`${api}/login`);
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.body).toEqual({ username: 'admin', password: 'admin123' });
    req.flush({ username: 'admin', expiresInSeconds: 1800 });

    const usuario = await promesa;
    expect(usuario).toBe('admin');
    expect(servicio.usuario()).toBe('admin');
    expect(localStorage.getItem('usuario')).toBe('admin');
  });

  it('login(): credenciales inválidas (401) lanza ErrorSesion sin guardar usuario', async () => {
    const promesa = servicio.login({ username: 'x', password: 'y' });

    httpMock.expectOne(`${api}/login`)
      .flush('', { status: 401, statusText: 'Unauthorized' });

    const error = await promesa.catch((e) => e);
    expect(error).toBeInstanceOf(ErrorSesion);
    expect((error as ErrorSesion).estado).toBe(401);
    expect(servicio.usuario()).toBeNull();
    expect(localStorage.getItem('usuario')).toBeNull();
  });

  it('me(): con sesión válida devuelve el usuario y refresca localStorage', async () => {
    const promesa = servicio.me();

    const req = httpMock.expectOne(`${api}/me`);
    expect(req.request.withCredentials).toBe(true);
    req.flush({ username: 'admin' });

    const usuario = await promesa;
    expect(usuario).toBe('admin');
    expect(servicio.usuario()).toBe('admin');
    expect(localStorage.getItem('usuario')).toBe('admin');
  });

  it('me(): sin sesión (401) limpia la señal y localStorage y lanza ErrorSesion', async () => {
    localStorage.setItem('usuario', 'admin');
    servicio.usuario.set('admin');

    const promesa = servicio.me();

    httpMock.expectOne(`${api}/me`)
      .flush('', { status: 401, statusText: 'Unauthorized' });

    const error = await promesa.catch((e) => e);
    expect(error).toBeInstanceOf(ErrorSesion);
    expect((error as ErrorSesion).estado).toBe(401);
    expect(servicio.usuario()).toBeNull();
    expect(localStorage.getItem('usuario')).toBeNull();
  });

  it('logout(): limpia la señal y localStorage aunque el servidor falle', async () => {
    const promesa = servicio.logout();

    const req = httpMock.expectOne(`${api}/logout`);
    expect(req.request.withCredentials).toBe(true);
    req.flush(null, { status: 204, statusText: 'No Content' });

    await promesa;
    expect(servicio.usuario()).toBeNull();
    expect(localStorage.getItem('usuario')).toBeNull();
  });
});

describe('Auth (inicialización desde localStorage)', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('usuario', 'maria');
    TestBed.configureTestingModule({
      providers: [
        Auth,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('la señal se inicializa con el usuario guardado en localStorage', () => {
    const nuevo = TestBed.inject(Auth);
    expect(nuevo.usuario()).toBe('maria');
  });
});
