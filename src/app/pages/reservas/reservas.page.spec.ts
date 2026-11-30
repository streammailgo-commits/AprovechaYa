import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { Establecimiento, Oferta, Reserva } from '../../data/data.models';
import { routes } from '../../app.routes';
import { ReservasPage } from './reservas.page';

describe('ReservasPage', () => {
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

  it('shows active reservations and moves cancelled ones to history while restoring stock', async () => {
    const reservation: Reserva = {
      id: 'RES002',
      consumidorId: 'PER001',
      ofertaId: 'OFE001',
      cantidad: 2,
      precioUnitario: 10000,
      fechaReserva: '2026-11-24T10:00:00.000Z',
      codigoReserva: 'ABC124',
      estado: 'pendiente',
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
      imagen: 'assets/images/ofertas/caja.png',
      estado: 'publicada',
    };
    const establishment: Establecimiento = {
      id: 'EST001',
      perfilId: 'PER002',
      nombre: 'Panadería El Trigal',
      ubicacion: { direccion: 'Calle 10 # 20-30', latitud: 4.60971, longitud: -74.08175 },
    };
    localStorage.setItem('aprovechaya:reservas', JSON.stringify([reservation]));
    localStorage.setItem('aprovechaya:ofertas', JSON.stringify([offer]));
    localStorage.setItem('aprovechaya:establecimientos', JSON.stringify([establishment]));
    localStorage.setItem(
      'aprovechaya:perfiles',
      JSON.stringify([{ id: 'PER001', tipo: 'consumidor', nombre: 'Juan Pérez' }]),
    );

    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/reservas', ReservasPage);

    expect(page.activeReservations()).toHaveLength(1);
    expect(page.reservationViews()[0].oferta?.nombre).toBe('Caja sorpresa');
    page.requestCancellation('RES002');
    page.confirmCancellation('RES002');

    const savedReservations = JSON.parse(localStorage.getItem('aprovechaya:reservas') ?? '[]') as Reserva[];
    const savedOffers = JSON.parse(localStorage.getItem('aprovechaya:ofertas') ?? '[]') as Oferta[];

    expect(page.activeReservations()).toHaveLength(0);
    expect(page.historicalReservations()[0].reserva.estado).toBe('cancelada');
    expect(savedReservations[0].ofertaId).toBe('OFE001');
    expect(savedReservations[0].consumidorId).toBe('PER001');
    expect(savedOffers[0].cantidadDisponible).toBe(5);
  });
});
