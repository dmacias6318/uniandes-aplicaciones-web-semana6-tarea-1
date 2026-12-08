import { Component, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Auth } from '../../services/auth';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login implements OnInit {

  frmLogin: FormGroup;
  mensajeError = signal<string | null>(null);
  enviando = signal(false);

  constructor(
    private fb: FormBuilder,
    private readonly _auth: Auth,
    private readonly router: Router,
    private readonly ruta: ActivatedRoute
  ) {
    this.frmLogin = fb.group({
      username: ['admin', Validators.required],
      password: ['admin123', Validators.required]
    });
  }

  ngOnInit(): void {
    this.mensajeError.set(this._auth.motivoRedireccion);
    this._auth.motivoRedireccion = null;

    this._auth.me().then(() => this.router.navigate(['/'])).catch(() => undefined);
  }

  async ingresar(): Promise<void> {
    if (this.frmLogin.invalid) {
      this.frmLogin.markAllAsTouched();
      return;
    }

    this.enviando.set(true);
    this.mensajeError.set(null);
    try {
      await this._auth.login(this.frmLogin.value);

      const retorno = this.ruta.snapshot.queryParamMap.get('returnUrl');
      const destino = retorno && /^\/(?!\/)/.test(retorno) ? retorno : '/';
      await this.router.navigate([destino]);
    } catch (error) {
      this.mensajeError.set(error instanceof Error ? error.message : 'Error inesperado.');
    } finally {
      this.enviando.set(false);
    }
  }
}
