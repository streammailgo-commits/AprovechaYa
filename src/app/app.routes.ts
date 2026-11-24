import { Routes } from '@angular/router';
import { MainPage } from './pages/main/main.page';
import { OfertasPage } from './pages/ofertas/ofertas.page';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'main' },
  { path: 'main', component: MainPage },
  { path: 'ofertas', component: OfertasPage },
  { path: '**', redirectTo: 'main' },
];
