import type { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('@features/builder/builder.page').then((m) => m.BuilderPage),
    title: 'DockForge — Compose Builder',
  },
  { path: '**', redirectTo: '' },
];
