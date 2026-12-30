import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';

const requireSession: CanActivateFn = () =>
  !!localStorage.getItem('nexostock-token') || inject(Router).parseUrl('/welcome');

export const routes: Routes = [
  { path: 'welcome', loadComponent: () => import('./pages/welcome/welcome-page').then((m) => m.WelcomePage) },
  {
    path: 'main',
    canActivate: [requireSession],
    loadComponent: () => import('./pages/main/main-page').then((m) => m.MainPage),
  },
  {
    path: 'old',
    canActivate: [requireSession],
    loadComponent: () => import('./pages/old/old-page').then((m) => m.OldPage),
  },
  { path: '', pathMatch: 'full', redirectTo: 'welcome' },
  { path: '**', redirectTo: 'welcome' },
];
