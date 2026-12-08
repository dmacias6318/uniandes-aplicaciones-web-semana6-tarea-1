import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface ICredenciales {
  username: string;
  password: string;
}

export interface IRespuestaLogin {
  username: string;
  expiresInSeconds: number;
}

export class ErrorSesion extends Error {
  constructor(
    mensaje: string,
    public readonly estado?: number
  ) {
    super(mensaje);
    this.name = 'ErrorSesion';
  }
}

const CLAVE_USUARIO = 'usuario';

@Service()
export class Auth {

  readonly apiUrl: string = 'http://localhost:5198/api/auth';

  readonly usuario = signal<string | null>(_leerUsuarioGuardado());

  motivoRedireccion: string | null = null;

  private readonly _http = inject(HttpClient);

  usuarioGuardado(): string | null {
    return _leerUsuarioGuardado();
  }

  async login(credenciales: ICredenciales): Promise<string> {
    try {
      const respuesta = await firstValueFrom(
        this._http.post<IRespuestaLogin>(
          `${this.apiUrl}/login`,
          credenciales,
          { withCredentials: true }
        )
      );
      _guardarUsuario(respuesta.username);
      this.usuario.set(respuesta.username);
      return respuesta.username;
    } catch (error) {
      throw this._traducirError(error);
    }
  }

  async me(): Promise<string> {
    try {
      const respuesta = await firstValueFrom(
        this._http.get<{ username: string }>(
          `${this.apiUrl}/me`,
          { withCredentials: true }
        )
      );
      _guardarUsuario(respuesta.username);
      this.usuario.set(respuesta.username);
      return respuesta.username;
    } catch (error) {
      _borrarUsuario();
      this.usuario.set(null);
      throw this._traducirError(error);
    }
  }

  async logout(): Promise<void> {
    try {
      await firstValueFrom(
        this._http.post<void>(
          `${this.apiUrl}/logout`,
          null,
          { withCredentials: true }
        )
      );
    } finally {
      _borrarUsuario();
      this.usuario.set(null);
    }
  }

  private _traducirError(error: unknown): Error {
    if (error instanceof HttpErrorResponse) {
      switch (error.status) {
        case 400:
          return new ErrorSesion(
            'Solicitud incompleta. Revisa los datos e intenta de nuevo.',
            error.status
          );
        case 401:
          return new ErrorSesion(
            'Usuario o contraseña incorrectos, o tu sesión expiró. Inicia sesión para continuar.',
            error.status
          );
        case 403:
          return new ErrorSesion('No tienes permiso para esta operación.', error.status);
        case 503:
          return new ErrorSesion(
            'El servidor no está disponible en este momento. Intenta más tarde.',
            error.status
          );
        default:
          return new ErrorSesion(
            'No se pudo conectar con el servidor. Verifica que el backend esté ejecutándose.',
            error.status ?? 0
          );
      }
    }
    return new ErrorSesion('No se pudo conectar con el servidor. Verifica que el backend esté ejecutándose.');
  }
}

function _leerUsuarioGuardado(): string | null {
  try {
    return localStorage.getItem(CLAVE_USUARIO);
  } catch {
    return null;
  }
}

function _guardarUsuario(nombre: string): void {
  try {
    localStorage.setItem(CLAVE_USUARIO, nombre);
  } catch {
  }
}

function _borrarUsuario(): void {
  try {
    localStorage.removeItem(CLAVE_USUARIO);
  } catch {
  }
}
