import { Routes } from '@angular/router';
import { InicioPage } from './pages/inicio/inicio.page';
import { MainPage } from './pages/main/main.page';
import { OfertaDetallePage } from './pages/oferta-detalle/oferta-detalle.page';
import { OfertasPage } from './pages/ofertas/ofertas.page';
import { ReservaConfirmadaPage } from './pages/reserva-confirmada/reserva-confirmada.page';
import { ReservasPage } from './pages/reservas/reservas.page';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'main' },
  { path: 'main', component: MainPage },
  {
    path: 'inicio/ofertas/nueva',
    loadComponent: () => import('./pages/nueva-oferta/nueva-oferta.page').then((module) => module.NuevaOfertaPage),
  },
  {
    path: 'inicio/ofertas/editar/:offerId',
    loadComponent: () => import('./pages/nueva-oferta/nueva-oferta.page').then((module) => module.NuevaOfertaPage),
  },
  {
    path: 'inicio/entregas',
    loadComponent: () => import('./pages/entregas/entregas.page').then((module) => module.EntregasPage),
  },
  {
    path: 'inicio/perfil',
    loadComponent: () => import('./pages/perfil/perfil.page').then((module) => module.PerfilPage),
    data: { profileType: 'comerciante' },
  },
  {
    path: 'perfil/datos-personales',
    loadComponent: () => import('./pages/perfil/perfil.page').then((module) => module.PerfilPage),
    data: { profileType: 'consumidor', profileSection: 'personal' },
  },
  {
    path: 'perfil/ubicacion',
    loadComponent: () => import('./pages/perfil/perfil.page').then((module) => module.PerfilPage),
    data: { profileType: 'consumidor', profileSection: 'location' },
  },
  {
    path: 'perfil/notificaciones',
    loadComponent: () => import('./pages/perfil/perfil.page').then((module) => module.PerfilPage),
    data: { profileType: 'consumidor', profileSection: 'notifications' },
  },
  {
    path: 'perfil/ayuda',
    loadComponent: () => import('./pages/perfil/perfil.page').then((module) => module.PerfilPage),
    data: { profileType: 'consumidor', profileSection: 'help' },
  },
  {
    path: 'perfil',
    loadComponent: () => import('./pages/perfil/perfil.page').then((module) => module.PerfilPage),
    data: { profileType: 'consumidor', profileSection: 'overview' },
  },
  { path: 'inicio', component: InicioPage },
  { path: 'ofertas/:offerId', component: OfertaDetallePage },
  { path: 'ofertas', component: OfertasPage },
  { path: 'reservas/confirmacion/:reservationId', component: ReservaConfirmadaPage },
  { path: 'reservas', component: ReservasPage },
  { path: '**', redirectTo: 'main' },
];
