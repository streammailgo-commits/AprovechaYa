import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { Establecimiento, Oferta, Perfil, Reserva } from '../../data/data.models';
import { routes } from '../../app.routes';
import { InicioPage } from './inicio.page';

describe('InicioPage', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter(routes)],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('loads the merchant dashboard for its own establishment and pending reservations', async () => {
    const profiles: Perfil[] = [
      { id: 'PER001', tipo: 'consumidor', nombre: 'Juan Pérez' },
      { id: 'PER002', tipo: 'comerciante', nombre: 'Carlos Gómez' },
    ];
    const establishment: Establecimiento = {
      id: 'EST001',
      perfilId: 'PER002',
      nombre: 'Panadería El Trigal',
      ubicacion: { direccion: 'Calle 10 # 20-30', latitud: 4.60971, longitud: -74.08175 },
    };
    const offers: Oferta[] = [
      {
        id: 'OFE001',
        establecimientoId: 'EST001',
        categoriaId: 'CAT001',
        nombre: 'Caja sorpresa',
        descripcion: 'Productos variados de panadería',
        precioOriginal: 20000,
        precioOferta: 10000,
        cantidadDisponible: 3,
        horaLimiteRecogida: '18:00',
        imagen: 'assets/images/ofertas/caja.png',
        estado: 'publicada',
      },
      {
        id: 'OFE002',
        establecimientoId: 'EST002',
        categoriaId: 'CAT001',
        nombre: 'Oferta de otro comercio',
        descripcion: 'No debe aparecer en este panel',
        precioOriginal: 15000,
        precioOferta: 7000,
        cantidadDisponible: 4,
        horaLimiteRecogida: '17:00',
        imagen: 'assets/images/ofertas/otra.png',
        estado: 'publicada',
      },
    ];
    const reservations: Reserva[] = [
      {
        id: 'RES001',
        consumidorId: 'PER001',
        ofertaId: 'OFE001',
        cantidad: 2,
        precioUnitario: 10000,
        fechaReserva: '2026-11-24T10:00:00',
        codigoReserva: 'ABC123',
        estado: 'pendiente',
      },
      {
        id: 'RES002',
        consumidorId: 'PER001',
        ofertaId: 'OFE002',
        cantidad: 1,
        precioUnitario: 7000,
        fechaReserva: '2026-11-24T10:00:00',
        codigoReserva: 'ABC124',
        estado: 'pendiente',
      },
    ];
    localStorage.setItem('aprovechaya:perfiles', JSON.stringify(profiles));
    localStorage.setItem('aprovechaya:establecimientos', JSON.stringify([establishment]));
    localStorage.setItem('aprovechaya:ofertas', JSON.stringify(offers));
    localStorage.setItem('aprovechaya:reservas', JSON.stringify(reservations));

    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/inicio', InicioPage);

    expect(page.establishment()?.nombre).toBe('Panadería El Trigal');
    expect(page.merchantOffers()).toHaveLength(1);
    expect(page.activeOfferCount()).toBe(1);
    expect(page.pendingDeliveryCount()).toBe(1);

    page.requestOfferDeletion('OFE001');
    expect(page.actionError()).toContain('tiene reservas asociadas');
    expect(page.deleteConfirmationId()).toBeNull();
    expect(JSON.parse(localStorage.getItem('aprovechaya:ofertas') ?? '[]')).toHaveLength(2);
  });

  it('deletes a merchant offer after confirmation when it has no reservations', async () => {
    const profiles: Perfil[] = [{ id: 'PER002', tipo: 'comerciante', nombre: 'Carlos Gómez' }];
    const establishment: Establecimiento = {
      id: 'EST001',
      perfilId: 'PER002',
      nombre: 'Panadería El Trigal',
      ubicacion: { direccion: 'Calle 10 # 20-30', latitud: 4.60971, longitud: -74.08175 },
    };
    const offer: Oferta = {
      id: 'OFE001',
      establecimientoId: 'EST001',
      categoriaId: 'CAT001',
      nombre: 'Caja sorpresa',
      descripcion: 'Productos variados de panadería',
      precioOriginal: 20000,
      precioOferta: 10000,
      cantidadDisponible: 3,
      horaLimiteRecogida: '18:00',
      imagen: '',
      estado: 'publicada',
    };
    localStorage.setItem('aprovechaya:perfiles', JSON.stringify(profiles));
    localStorage.setItem('aprovechaya:establecimientos', JSON.stringify([establishment]));
    localStorage.setItem('aprovechaya:ofertas', JSON.stringify([offer]));
    localStorage.setItem('aprovechaya:reservas', JSON.stringify([]));

    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/inicio', InicioPage);
    page.requestOfferDeletion('OFE001');
    expect(page.deleteConfirmationId()).toBe('OFE001');

    page.confirmOfferDeletion('OFE001');

    expect(page.merchantOffers()).toHaveLength(0);
    expect(JSON.parse(localStorage.getItem('aprovechaya:ofertas') ?? '[]')).toEqual([]);
    expect(page.actionNotice()).toBe('Oferta eliminada correctamente.');
  });
});
