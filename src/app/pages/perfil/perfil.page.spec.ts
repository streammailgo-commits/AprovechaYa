import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type {
  Consumidor,
  Establecimiento,
  NotificacionOferta,
  Oferta,
  Perfil,
  Preferencia,
  Reserva,
} from '../../data/data.models';
import { routes } from '../../app.routes';
import { PerfilPage } from './perfil.page';

describe('PerfilPage', () => {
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
        correo: 'contacto@eltrigal.example',
        telefono: '+57 300 000 0000',
        ubicacion: { direccion: 'Calle 10 # 20-30', latitud: 4.60971, longitud: -74.08175 },
      },
      {
        id: 'EST002',
        perfilId: 'PER003',
        nombre: 'Otro comercio',
        ubicacion: { direccion: 'Calle 1', latitud: 4.6, longitud: -74.0 },
      },
    ];
    const consumers: Consumidor[] = [
      {
        perfilId: 'PER001',
        correo: 'juan.perez@example.com',
        telefono: '+57 300 000 0000',
        direccion: 'Bogotá, Colombia',
      },
    ];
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
    ];
    const preferences: Preferencia[] = [];
    localStorage.setItem('aprovechaya:perfiles', JSON.stringify(profiles));
    localStorage.setItem('aprovechaya:establecimientos', JSON.stringify(establishments));
    localStorage.setItem('aprovechaya:consumidores', JSON.stringify(consumers));
    localStorage.setItem('aprovechaya:ofertas', JSON.stringify(offers));
    localStorage.setItem('aprovechaya:reservas', JSON.stringify(reservations));
    localStorage.setItem('aprovechaya:preferencias', JSON.stringify(preferences));
    localStorage.setItem('aprovechaya:notificaciones', JSON.stringify([]));
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('shows the consumer profile design with saved impact metrics and section links', async () => {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/perfil', PerfilPage);

    expect(page.isConsumerOverview()).toBe(true);
    expect(page.productsRescued()).toBe(2);
    expect(page.moneySaved()).toBe(20000);
    expect(harness.routeNativeElement?.textContent).toContain('Datos personales');
    expect(harness.routeNativeElement?.textContent).toContain('Ayuda y soporte');
  });

  it('updates consumer contact details and preserves the other profile', async () => {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/perfil/datos-personales', PerfilPage);
    page.consumerForm.set({
      nombre: 'Juan Pérez Actualizado',
      correo: 'juan.nuevo@example.com',
      telefono: '+57 311 123 4567',
      direccion: 'Medellín, Colombia',
    });

    page.saveProfile();

    const savedConsumers = JSON.parse(localStorage.getItem('aprovechaya:consumidores') ?? '[]') as Consumidor[];
    const savedProfiles = JSON.parse(localStorage.getItem('aprovechaya:perfiles') ?? '[]') as Perfil[];
    expect(savedConsumers[0]).toEqual({
      perfilId: 'PER001',
      correo: 'juan.nuevo@example.com',
      telefono: '+57 311 123 4567',
      direccion: 'Medellín, Colombia',
    });
    expect(savedProfiles).toEqual([
      { id: 'PER001', tipo: 'consumidor', nombre: 'Juan Pérez Actualizado' },
      { id: 'PER002', tipo: 'comerciante', nombre: 'Carlos Gómez' },
    ]);
    expect(page.saveNotice()).toContain('guardaron correctamente');
  });

  it('updates only the consumer location from its own profile section', async () => {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/perfil/ubicacion', PerfilPage);
    page.consumerForm.update((form) => ({ ...form, direccion: 'Calle 80, Bogotá' }));

    page.saveProfile();

    const savedConsumers = JSON.parse(localStorage.getItem('aprovechaya:consumidores') ?? '[]') as Consumidor[];
    const savedProfiles = JSON.parse(localStorage.getItem('aprovechaya:perfiles') ?? '[]') as Perfil[];
    expect(savedConsumers[0].direccion).toBe('Calle 80, Bogotá');
    expect(savedConsumers[0].correo).toBe('juan.perez@example.com');
    expect(savedProfiles[0].nombre).toBe('Juan Pérez');
  });

  it('persists consumer notification preferences without dropping other profile data', async () => {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/perfil/notificaciones', PerfilPage);
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = false;
    const changeEvent = new Event('change');
    Object.defineProperty(changeEvent, 'target', { value: checkbox });

    page.updateNotifications(changeEvent);

    const savedPreferences = JSON.parse(
      localStorage.getItem('aprovechaya:preferencias') ?? '[]',
    ) as Preferencia[];
    expect(savedPreferences).toEqual([
      {
        perfilId: 'PER001',
        categoriasFavoritas: [],
        ofertasFavoritas: [],
        establecimientosFavoritos: [],
        notificacionesActivas: false,
      },
    ]);
    expect(page.notificationsEnabled()).toBe(false);
  });

  it('shows and marks read only new offers from establishments the consumer follows', async () => {
    const preference: Preferencia = {
      perfilId: 'PER001',
      categoriasFavoritas: [],
      ofertasFavoritas: [],
      establecimientosFavoritos: ['EST001'],
      notificacionesActivas: true,
    };
    const notifications: NotificacionOferta[] = [
      {
        id: 'NOT001',
        ofertaId: 'OFE001',
        establecimientoId: 'EST001',
        fechaPublicacion: '2026-11-30T14:00:00.000Z',
        leidaPor: [],
      },
      {
        id: 'NOT002',
        ofertaId: 'OFE001',
        establecimientoId: 'EST002',
        fechaPublicacion: '2026-11-30T14:05:00.000Z',
        leidaPor: [],
      },
    ];
    localStorage.setItem('aprovechaya:preferencias', JSON.stringify([preference]));
    localStorage.setItem('aprovechaya:notificaciones', JSON.stringify(notifications));

    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/perfil/notificaciones', PerfilPage);

    expect(page.notificationItems().map((item) => item.notification.id)).toEqual(['NOT001']);
    expect(page.unreadNotificationCount()).toBe(1);
    page.markNotificationRead('NOT001');

    const savedNotifications = JSON.parse(
      localStorage.getItem('aprovechaya:notificaciones') ?? '[]',
    ) as NotificacionOferta[];
    expect(savedNotifications[0].leidaPor).toEqual(['PER001']);
    expect(page.unreadNotificationCount()).toBe(0);
  });

  it('updates the merchant establishment and preserves its coordinates and other records', async () => {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/inicio/perfil', PerfilPage);
    page.establishmentForm.set({
      nombre: 'Panadería El Trigal Renovada',
      correo: 'hola@eltrigal.example',
      telefono: '+57 312 555 6677',
      direccion: 'Carrera 20 # 15-10',
    });

    page.saveProfile();

    const savedEstablishments = JSON.parse(
      localStorage.getItem('aprovechaya:establecimientos') ?? '[]',
    ) as Establecimiento[];
    expect(savedEstablishments).toHaveLength(2);
    expect(savedEstablishments[0]).toEqual({
      id: 'EST001',
      perfilId: 'PER002',
      nombre: 'Panadería El Trigal Renovada',
      correo: 'hola@eltrigal.example',
      telefono: '+57 312 555 6677',
      ubicacion: { direccion: 'Carrera 20 # 15-10', latitud: 4.60971, longitud: -74.08175 },
    });
    expect(page.saveNotice()).toContain('guardaron correctamente');
  });

  it('does not save consumer data with an invalid email address', async () => {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/perfil/datos-personales', PerfilPage);
    page.consumerForm.update((form) => ({ ...form, correo: 'correo-invalido' }));

    page.saveProfile();

    const savedConsumers = JSON.parse(localStorage.getItem('aprovechaya:consumidores') ?? '[]') as Consumidor[];
    expect(savedConsumers[0].correo).toBe('juan.perez@example.com');
    expect(page.formError()).toBe('Revisa que el correo y el teléfono sean válidos.');
  });
});
