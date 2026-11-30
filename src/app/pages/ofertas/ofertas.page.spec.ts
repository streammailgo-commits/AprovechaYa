import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { Establecimiento, Oferta, Perfil, Preferencia } from '../../data/data.models';
import { routes } from '../../app.routes';
import { OfertasPage } from './ofertas.page';

describe('OfertasPage', () => {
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
    ];
    const establishments: Establecimiento[] = [
      {
        id: 'EST001',
        perfilId: 'PER002',
        nombre: 'Panadería El Trigal',
        ubicacion: { direccion: 'Calle 10 # 20-30', latitud: 4.60971, longitud: -74.08175 },
      },
      {
        id: 'EST002',
        perfilId: 'PER003',
        nombre: 'Otro comercio',
        ubicacion: { direccion: 'Calle 1', latitud: 4.6, longitud: -74.0 },
      },
    ];
    const offers: Oferta[] = [
      {
        id: 'OFE001',
        establecimientoId: 'EST001',
        categoriaId: 'CAT001',
        nombre: 'Caja sorpresa',
        descripcion: 'Productos de panadería',
        precioOriginal: 20000,
        precioOferta: 10000,
        cantidadDisponible: 3,
        horaLimiteRecogida: '18:00',
        imagen: '',
        estado: 'publicada',
      },
      {
        id: 'OFE002',
        establecimientoId: 'EST001',
        categoriaId: 'CAT001',
        nombre: 'Pan del día',
        descripcion: 'Pan recién horneado',
        precioOriginal: 12000,
        precioOferta: 6000,
        cantidadDisponible: 2,
        horaLimiteRecogida: '18:00',
        imagen: '',
        estado: 'publicada',
      },
      {
        id: 'OFE003',
        establecimientoId: 'EST002',
        categoriaId: 'CAT001',
        nombre: 'Fruta variada',
        descripcion: 'Selección de frutas',
        precioOriginal: 10000,
        precioOferta: 5000,
        cantidadDisponible: 2,
        horaLimiteRecogida: '18:00',
        imagen: '',
        estado: 'publicada',
      },
    ];
    localStorage.setItem('aprovechaya:perfiles', JSON.stringify(profiles));
    localStorage.setItem('aprovechaya:establecimientos', JSON.stringify(establishments));
    localStorage.setItem('aprovechaya:ofertas', JSON.stringify(offers));
    localStorage.setItem('aprovechaya:categorias', JSON.stringify([{ id: 'CAT001', nombre: 'Panadería' }]));
    localStorage.setItem('aprovechaya:preferencias', JSON.stringify([]));
    localStorage.setItem('aprovechaya:notificaciones', JSON.stringify([]));
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('follows an establishment while at least one of its offers is hearted', async () => {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/ofertas', OfertasPage);

    page.toggleFavorite('OFE001');
    page.toggleFavorite('OFE002');
    page.toggleFavorite('OFE001');

    let preferences = JSON.parse(
      localStorage.getItem('aprovechaya:preferencias') ?? '[]',
    ) as Preferencia[];
    expect(preferences[0].ofertasFavoritas).toEqual(['OFE002']);
    expect(preferences[0].establecimientosFavoritos).toEqual(['EST001']);

    page.toggleFavorite('OFE002');
    preferences = JSON.parse(localStorage.getItem('aprovechaya:preferencias') ?? '[]') as Preferencia[];
    expect(preferences[0].ofertasFavoritas).toEqual([]);
    expect(preferences[0].establecimientosFavoritos).toEqual([]);
  });

  it('keeps preferred establishments isolated by consumer profile', async () => {
    const preferences: Preferencia[] = [
      {
        perfilId: 'PER002',
        categoriasFavoritas: [],
        ofertasFavoritas: [],
        establecimientosFavoritos: ['EST002'],
        notificacionesActivas: true,
      },
    ];
    localStorage.setItem('aprovechaya:preferencias', JSON.stringify(preferences));

    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/ofertas', OfertasPage);
    page.toggleFavorite('OFE003');

    const savedPreferences = JSON.parse(
      localStorage.getItem('aprovechaya:preferencias') ?? '[]',
    ) as Preferencia[];
    expect(savedPreferences).toHaveLength(2);
    expect(savedPreferences.find((item) => item.perfilId === 'PER001')?.establecimientosFavoritos)
      .toEqual(['EST002']);
    expect(savedPreferences.find((item) => item.perfilId === 'PER002')?.establecimientosFavoritos)
      .toEqual(['EST002']);
  });

  it('shows unread notifications for followed establishments only', async () => {
    localStorage.setItem(
      'aprovechaya:preferencias',
      JSON.stringify([{
        perfilId: 'PER001',
        categoriasFavoritas: [],
        ofertasFavoritas: [],
        establecimientosFavoritos: ['EST001'],
        notificacionesActivas: true,
      }]),
    );
    localStorage.setItem(
      'aprovechaya:notificaciones',
      JSON.stringify([
        {
          id: 'NOT001',
          ofertaId: 'OFE001',
          establecimientoId: 'EST001',
          fechaPublicacion: '2026-11-24T10:00:00.000Z',
          leidaPor: [],
        },
        {
          id: 'NOT002',
          ofertaId: 'OFE003',
          establecimientoId: 'EST002',
          fechaPublicacion: '2026-11-24T11:00:00.000Z',
          leidaPor: [],
        },
      ]),
    );

    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/ofertas', OfertasPage);

    expect(page.unreadNotificationCount()).toBe(1);
    expect(harness.routeNativeElement?.querySelector('.notification-badge')?.textContent?.trim()).toBe('1');
  });
});
