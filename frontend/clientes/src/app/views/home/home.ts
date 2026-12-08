import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { Auth } from '../../services/auth';

@Component({
  selector: 'app-home',
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home {

  readonly auth = inject(Auth);
  private readonly router = inject(Router);

  estadoValidacion = signal<'inactivo' | 'validando' | 'valida' | 'invalida'>('inactivo');

  async validarSesion(): Promise<void> {
    this.estadoValidacion.set('validando');
    try {
      await this.auth.me();
      this.estadoValidacion.set('valida');
    } catch {
      this.estadoValidacion.set('invalida');
      await this.router.navigate(['/login']);
    }
  }

  async cerrarSesion(): Promise<void> {
    const resultado = await Swal.fire({
      title: '¿Cerrar sesión?',
      text: 'Tu sesión actual terminará y volverás al inicio de sesión.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, cerrar sesión',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc3545',
      cancelButtonColor: '#6c757d'
    });

    if (!resultado.isConfirmed) {
      return;
    }

    try {
      await this.auth.logout();
    } catch {
    }
    await this.router.navigate(['/login']);
  }
}
