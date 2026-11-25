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
  { path: 'inicio', component: InicioPage },
  { path: 'ofertas/:offerId', component: OfertaDetallePage },
  { path: 'ofertas', component: OfertasPage },
  { path: 'reservas/confirmacion/:reservationId', component: ReservaConfirmadaPage },
  { path: 'reservas', component: ReservasPage },
  { path: '**', redirectTo: 'main' },
];
