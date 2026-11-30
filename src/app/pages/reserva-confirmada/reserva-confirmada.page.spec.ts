import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { ReservaConfirmadaPage } from './reserva-confirmada.page';

describe('ReservaConfirmadaPage', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('aprovechaya:preferencias', JSON.stringify([]));
    localStorage.setItem('aprovechaya:notificaciones', JSON.stringify([]));
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideRouter(routes)],
    });
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('loads the confirmation details from the locally saved reservation', async () => {
    localStorage.setItem(
      'aprovechaya:reservas',
      JSON.stringify([
        {
          id: 'RES001',
          consumidorId: 'PER001',
          ofertaId: 'OFE001',
          cantidad: 1,
          precioUnitario: 10000,
          fechaReserva: '2026-11-24T10:00:00.000Z',
          codigoReserva: 'AY-4827',
          estado: 'pendiente',
        },
      ]),
    );
    localStorage.setItem(
      'aprovechaya:ofertas',
      JSON.stringify([
        {
          id: 'OFE001',
          establecimientoId: 'EST001',
          categoriaId: 'CAT001',
          nombre: 'Caja sorpresa',
          descripcion: 'Productos variados de panadería',
          precioOriginal: 20000,
          precioOferta: 10000,
          cantidadDisponible: 4,
          horaLimiteRecogida: '18:00',
          imagen: 'assets/images/ofertas/caja.png',
          estado: 'publicada',
        },
      ]),
    );
    localStorage.setItem(
      'aprovechaya:establecimientos',
      JSON.stringify([
        {
          id: 'EST001',
          perfilId: 'PER002',
          nombre: 'Panadería El Trigal',
          ubicacion: { direccion: 'Calle 10 # 20-30', latitud: 4.60971, longitud: -74.08175 },
        },
      ]),
    );
    localStorage.setItem('aprovechaya:categorias', JSON.stringify([{ id: 'CAT001', nombre: 'Panadería' }]));

    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/reservas/confirmacion/RES001', ReservaConfirmadaPage);

    expect(page.reservation()?.codigoReserva).toBe('AY-4827');
    expect(page.offerTitle()).toBe('Caja sorpresa de panadería');
    expect(page.heading()).toBe('Tu comida ya te está esperando.');
    expect(page.pickupLabel()).toBe('Hoy, antes de 18:00');
  });
});
