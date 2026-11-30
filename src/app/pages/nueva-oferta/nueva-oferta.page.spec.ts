import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type {
  Categoria,
  Establecimiento,
  NotificacionOferta,
  Oferta,
  Perfil,
} from '../../data/data.models';
import { routes } from '../../app.routes';
import { NuevaOfertaPage } from './nueva-oferta.page';

describe('NuevaOfertaPage', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter(routes)],
    });
    http = TestBed.inject(HttpTestingController);

    const profiles: Perfil[] = [{ id: 'PER002', tipo: 'comerciante', nombre: 'Carlos Gómez' }];
    const establishment: Establecimiento = {
      id: 'EST001',
      perfilId: 'PER002',
      nombre: 'Panadería El Trigal',
      ubicacion: { direccion: 'Calle 10 # 20-30', latitud: 4.60971, longitud: -74.08175 },
    };
    const categories: Categoria[] = [{ id: 'CAT003', nombre: 'Postres' }];
    const offers: Oferta[] = [
      {
        id: 'OFE002',
        establecimientoId: 'EST001',
        categoriaId: 'CAT003',
        nombre: 'Oferta existente',
        descripcion: 'Oferta para probar el siguiente identificador',
        precioOriginal: 20000,
        precioOferta: 10000,
        cantidadDisponible: 2,
        horaLimiteRecogida: '18:00',
        imagen: '',
        estado: 'publicada',
      },
    ];
    localStorage.setItem('aprovechaya:perfiles', JSON.stringify(profiles));
    localStorage.setItem('aprovechaya:establecimientos', JSON.stringify([establishment]));
    localStorage.setItem('aprovechaya:categorias', JSON.stringify(categories));
    localStorage.setItem('aprovechaya:ofertas', JSON.stringify(offers));
    localStorage.setItem('aprovechaya:reservas', JSON.stringify([]));
    localStorage.setItem('aprovechaya:notificaciones', JSON.stringify([]));
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('publishes the offer for the merchant establishment and persists it locally', async () => {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/inicio/ofertas/nueva', NuevaOfertaPage);
    page.form.set({
      nombre: 'Pack de postres del día',
      descripcion: 'Selección de postres frescos disponibles al cierre.',
      categoriaId: 'CAT003',
      precioOriginal: '32000',
      precioOferta: '15000',
      cantidadDisponible: '4',
      horaLimiteRecogida: '18:30',
    });

    await page.submitOffer();

    const savedOffers = JSON.parse(localStorage.getItem('aprovechaya:ofertas') ?? '[]') as Oferta[];
    expect(savedOffers).toHaveLength(2);
    expect(savedOffers[1]).toEqual({
      id: 'OFE003',
      establecimientoId: 'EST001',
      categoriaId: 'CAT003',
      nombre: 'Pack de postres del día',
      descripcion: 'Selección de postres frescos disponibles al cierre.',
      precioOriginal: 32000,
      precioOferta: 15000,
      cantidadDisponible: 4,
      horaLimiteRecogida: '18:30',
      imagen: '',
      estado: 'publicada',
    });
    const savedNotifications = JSON.parse(
      localStorage.getItem('aprovechaya:notificaciones') ?? '[]',
    ) as NotificacionOferta[];
    expect(savedNotifications).toHaveLength(1);
    expect(savedNotifications[0]).toMatchObject({
      id: 'NOT001',
      ofertaId: 'OFE003',
      establecimientoId: 'EST001',
      leidaPor: [],
    });
    expect(Number.isNaN(Date.parse(savedNotifications[0].fechaPublicacion))).toBe(false);
  });

  it('does not publish an offer when its reduced price is not lower than the original', async () => {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/inicio/ofertas/nueva', NuevaOfertaPage);
    page.form.set({
      nombre: 'Oferta inválida',
      descripcion: 'Precio de oferta incorrecto.',
      categoriaId: 'CAT003',
      precioOriginal: '10000',
      precioOferta: '10000',
      cantidadDisponible: '1',
      horaLimiteRecogida: '18:30',
    });

    await page.submitOffer();

    const savedOffers = JSON.parse(localStorage.getItem('aprovechaya:ofertas') ?? '[]') as Oferta[];
    expect(savedOffers).toHaveLength(1);
    expect(page.formError()).toBe('El precio reducido debe ser mayor que cero y menor que el precio original.');
  });

  it('updates the selected offer without duplicating it', async () => {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/inicio/ofertas/editar/OFE002', NuevaOfertaPage);

    expect(page.isEditing()).toBe(true);
    expect(page.form().nombre).toBe('Oferta existente');
    page.form.update((form) => ({
      ...form,
      nombre: 'Oferta actualizada',
      descripcion: 'Descripción actualizada.',
      precioOriginal: '24000',
      precioOferta: '12000',
      cantidadDisponible: '5',
    }));

    await page.submitOffer();

    const savedOffers = JSON.parse(localStorage.getItem('aprovechaya:ofertas') ?? '[]') as Oferta[];
    expect(savedOffers).toHaveLength(1);
    expect(savedOffers[0]).toMatchObject({
      id: 'OFE002',
      nombre: 'Oferta actualizada',
      descripcion: 'Descripción actualizada.',
      precioOriginal: 24000,
      precioOferta: 12000,
      cantidadDisponible: 5,
    });
    expect(JSON.parse(localStorage.getItem('aprovechaya:notificaciones') ?? '[]')).toEqual([]);
  });
});
