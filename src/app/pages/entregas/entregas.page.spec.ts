import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { Categoria, Establecimiento, Oferta, Perfil, Reserva } from '../../data/data.models';
import { routes } from '../../app.routes';
import { EntregasPage } from './entregas.page';

describe('EntregasPage', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter(routes)],
    });
    http = TestBed.inject(HttpTestingController);

    const profiles: Perfil[] = [
      { id: 'PER001', tipo: 'consumidor', nombre: 'Juan Pérez' },
      { id: 'PER002', tipo: 'comerciante', nombre: 'Carlos Gómez' },
      { id: 'PER003', tipo: 'consumidor', nombre: 'Otra persona' },
    ];
    const establishment: Establecimiento = {
      id: 'EST001',
      perfilId: 'PER002',
      nombre: 'Panadería El Trigal',
      ubicacion: { direccion: 'Calle 10 # 20-30', latitud: 4.60971, longitud: -74.08175 },
    };
    const categories: Categoria[] = [{ id: 'CAT001', nombre: 'Panadería' }];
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
        imagen: '',
        estado: 'publicada',
      },
      {
        id: 'OFE002',
        establecimientoId: 'EST002',
        categoriaId: 'CAT001',
        nombre: 'Oferta de otro comercio',
        descripcion: 'No corresponde a este comercio',
        precioOriginal: 20000,
        precioOferta: 10000,
        cantidadDisponible: 3,
        horaLimiteRecogida: '18:00',
        imagen: '',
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
        fechaReserva: '2026-11-24T10:00:00.000Z',
        codigoReserva: 'AY-4827',
        estado: 'pendiente',
      },
      {
        id: 'RES002',
        consumidorId: 'PER003',
        ofertaId: 'OFE002',
        cantidad: 1,
        precioUnitario: 10000,
        fechaReserva: '2026-11-24T10:00:00.000Z',
        codigoReserva: 'AY-4828',
        estado: 'pendiente',
      },
    ];
    localStorage.setItem('aprovechaya:perfiles', JSON.stringify(profiles));
    localStorage.setItem('aprovechaya:establecimientos', JSON.stringify([establishment]));
    localStorage.setItem('aprovechaya:categorias', JSON.stringify(categories));
    localStorage.setItem('aprovechaya:ofertas', JSON.stringify(offers));
    localStorage.setItem('aprovechaya:reservas', JSON.stringify(reservations));
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('shows only this merchant’s reservations and moves deliveries to completed in local storage', async () => {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/inicio/entregas', EntregasPage);

    expect(page.pendingDeliveries()).toHaveLength(1);
    expect(page.pendingDeliveries()[0].cliente?.nombre).toBe('Juan Pérez');
    expect(page.offerTitle(page.pendingDeliveries()[0].oferta)).toBe('Caja sorpresa de panadería');

    page.markAsDelivered('RES001');

    expect(page.pendingDeliveries()).toHaveLength(0);
    expect(page.completedDeliveries()).toHaveLength(1);
    expect(page.completedDeliveries()[0].reserva.estado).toBe('completada');
    const savedReservations = JSON.parse(localStorage.getItem('aprovechaya:reservas') ?? '[]') as Reserva[];
    expect(savedReservations[0].estado).toBe('completada');
    expect(savedReservations[1].estado).toBe('pendiente');
  });
});
