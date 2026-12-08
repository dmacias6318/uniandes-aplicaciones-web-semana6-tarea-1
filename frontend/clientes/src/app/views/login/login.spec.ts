import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Login } from './login';
import { Auth } from '../../services/auth';

describe('Login', () => {
  let auth: Auth;
  let httpMock: HttpTestingController;
  const api = 'http://localhost:5198/api/auth';

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        Auth,
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    });
    await TestBed.compileComponents();
    auth = TestBed.inject(Auth);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    try {
      httpMock.verify();
    } finally {
      TestBed.resetTestingModule();
    }
  });

  function resolverMeAnonimo() {
    httpMock.expectOne(`${api}/me`)
      .flush('', { status: 401, statusText: 'Unauthorized' });
  }

  it('los campos vienen precargados con las credenciales por defecto', async () => {
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    const componente = fixture.componentInstance;
    resolverMeAnonimo();
    await fixture.whenStable();

    expect(componente.frmLogin.get('username')?.value).toBe('admin');
    expect(componente.frmLogin.get('password')?.value).toBe('admin123');
  });

  it('formulario vacío: no envía y marca los campos como tocados', async () => {
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    const componente = fixture.componentInstance;
    resolverMeAnonimo();
    await fixture.whenStable();

    componente.frmLogin.setValue({ username: '', password: '' });
    expect(componente.frmLogin.invalid).toBe(true);
    void componente.ingresar();

    expect(componente.frmLogin.get('username')?.touched).toBe(true);
    expect(componente.frmLogin.get('password')?.touched).toBe(true);
    httpMock.expectNone(`${api}/login`);
  });

  it('submit se marca como enviando mientras dura la petición', async () => {
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    const componente = fixture.componentInstance;
    resolverMeAnonimo();
    await fixture.whenStable();

    componente.frmLogin.setValue({ username: 'admin', password: 'admin123' });
    void componente.ingresar();

    const loginReq = httpMock.expectOne(`${api}/login`);
    expect(componente.enviando()).toBe(true);

    loginReq.flush({ username: 'admin', expiresInSeconds: 1800 });
    await new Promise((r) => setTimeout(r, 0));

    expect(componente.enviando()).toBe(false);
  });

  it('credenciales inválidas: muestra mensaje de error claro en el alert', async () => {
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    const componente = fixture.componentInstance;
    resolverMeAnonimo();
    await fixture.whenStable();

    componente.frmLogin.setValue({ username: 'x', password: 'y' });
    void componente.ingresar();

    httpMock.expectOne(`${api}/login`)
      .flush('', { status: 401, statusText: 'Unauthorized' });

    await new Promise((r) => setTimeout(r, 0));
    fixture.detectChanges();

    expect(componente.mensajeError()).toBeTruthy();
    const html = fixture.nativeElement as HTMLElement;
    const alerta = html.querySelector('[role="alert"]');
    expect(alerta).toBeTruthy();
    expect(alerta?.textContent).toContain(componente.mensajeError() as string);
  });
});
