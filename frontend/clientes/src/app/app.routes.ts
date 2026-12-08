import { Routes } from '@angular/router';
import { Home } from './views/home/home';
import { Login } from './views/login/login';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
    { path: 'login', component: Login },
    { path: '', component: Home, pathMatch: 'full', canActivate: [authGuard] },
    { path: '**', redirectTo: '' }
];
