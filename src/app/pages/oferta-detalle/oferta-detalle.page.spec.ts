import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { Reserva } from '../../data/data.models';
import { routes } from '../../app.routes';
import { OfertaDetallePage } from './oferta-detalle.page';

describe('OfertaDetallePage', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('aprovechaya:preferencias', JSON.stringify([]));
    localStorage.setItem('aprovechaya:notificaciones', JSON.stringify([]));
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter(routes)],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('saves a reservation linked to the consumer and offer and updates availability', async () => {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/ofertas/OFE001', OfertaDetallePage);

    http.expectOne('assets/data/categorias.json').flush([{ id: 'CAT001', nombre: 'Panadería' }]);
    http.expectOne('assets/data/ofertas.json').flush([
      {
        id: 'OFE001',
        establecimientoId: 'EST001',
        categoriaId: 'CAT001',
        nombre: 'Caja sorpresa',
        descripcion: 'Productos variados de panadería',
        precioOriginal: 20000,
        precioOferta: 10000,
        cantidadDisponible: 5,
        horaLimiteRecogida: '18:00',
        imagen: 'assets/images/ofertas/caja.png',
        estado: 'publicada',
      },
    ]);
    http.expectOne('assets/data/establecimientos.json').flush([
      {
        id: 'EST001',
        perfilId: 'PER002',
        nombre: 'Panadería El Trigal',
        ubicacion: { direccion: 'Calle 10 # 20-30', latitud: 4.60971, longitud: -74.08175 },
      },
    ]);
    http.expectOne('assets/data/perfiles.json').flush([
      { id: 'PER001', tipo: 'consumidor', nombre: 'Juan Pérez' },
    ]);
    http.expectOne('assets/data/reservas.json').flush([
      {
        id: 'RES001',
        consumidorId: 'PER001',
        ofertaId: 'OFE001',
        cantidad: 1,
        precioUnitario: 10000,
        fechaReserva: '2026-11-24T10:00:00',
        codigoReserva: 'ABC123',
        estado: 'pendiente',
      },
    ]);

    for (let index = 0; index < 8; index++) {
      page.increaseQuantity();
    }
    expect(page.quantity()).toBe(5);
    page.decreaseQuantity();
    page.decreaseQuantity();
    page.decreaseQuantity();
    await page.reserveOffer();
    http.expectOne('assets/data/categorias.json').flush([{ id: 'CAT001', nombre: 'Panadería' }]);
    http.expectOne('assets/data/establecimientos.json').flush([
      {
        id: 'EST001',
        perfilId: 'PER002',
        nombre: 'Panadería El Trigal',
        ubicacion: { direccion: 'Calle 10 # 20-30', latitud: 4.60971, longitud: -74.08175 },
      },
    ]);

    const storedReservations = JSON.parse(localStorage.getItem('aprovechaya:reservas') ?? '[]') as Reserva[];
    const savedReservation = storedReservations.find((reservation) => reservation.id === 'RES002');
    const storedOffers = JSON.parse(localStorage.getItem('aprovechaya:ofertas') ?? '[]') as Array<{
      id: string;
      cantidadDisponible: number;
    }>;

    expect(savedReservation).toMatchObject({
      consumidorId: 'PER001',
      ofertaId: 'OFE001',
      cantidad: 2,
      precioUnitario: 10000,
      estado: 'pendiente',
    });
    expect(savedReservation?.codigoReserva).toMatch(/^AY-\d{4}$/);
    expect(storedOffers.find((offer) => offer.id === 'OFE001')?.cantidadDisponible).toBe(3);
    expect(TestBed.inject(Router).url).toBe('/reservas/confirmacion/RES002');

    await TestBed.inject(Router).navigateByUrl('/main');
  });
});
