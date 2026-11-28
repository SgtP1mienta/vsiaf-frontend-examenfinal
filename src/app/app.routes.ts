import { Routes } from '@angular/router';
import { authGuard } from '@core/auth/auth.guard';
import { Layout } from './layout/layout';
import { IndicesUfvComponent } from './components/indices-ufv/indices-ufv';
import { ModuloVistaComponent } from './components/modulo-vista/modulo-vista';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  {
    path: 'login',
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  {
    path: '',
    component: Layout,
    canActivate: [authGuard],
    children: [
      {
        path: 'home',
        loadChildren: () => import('./features/home/home.routes').then((m) => m.HOME_ROUTES),
      },
      { path: 'indices-ufv', component: IndicesUfvComponent },
      { path: 'activos-fijos', component: ModuloVistaComponent, data: { modulo: 'activos' } },
      { path: 'grupos-auxiliares', component: ModuloVistaComponent, data: { modulo: 'grupos' } },
      { path: 'oficinas-responsables', component: ModuloVistaComponent, data: { modulo: 'oficinas' } },
      { path: 'reportes', component: ModuloVistaComponent, data: { modulo: 'reportes' } },
      { path: 'administradores', component: ModuloVistaComponent, data: { modulo: 'admin' } },
      { path: 'respaldos-bd', component: ModuloVistaComponent, data: { modulo: 'respaldos' } },
      { path: 'administrar-unidad', component: ModuloVistaComponent, data: { modulo: 'unidad' } },
      { path: 'localizacion-bd', component: ModuloVistaComponent, data: { modulo: 'localizacion' } },
    ],
  },
  { path: '**', redirectTo: 'login' },
];