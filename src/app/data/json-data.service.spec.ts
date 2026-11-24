import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { JsonDataService } from './json-data.service';

describe('JsonDataService', () => {
  let service: JsonDataService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(JsonDataService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('loads a collection from its bundled JSON file', () => {
    let loaded: unknown;
    service.loadCollection('categorias').subscribe((data) => (loaded = data));

    const request = http.expectOne('assets/data/categorias.json');
    request.flush([{ id: 'CAT001', nombre: 'Panadería' }]);

    expect(loaded).toEqual([{ id: 'CAT001', nombre: 'Panadería' }]);
  });

  it('uses the locally saved collection instead of the bundled JSON', () => {
    const saved = [{ id: 'CAT004', nombre: 'Bebidas' }];
    service.saveCollection('categorias', saved);

    let loaded: unknown;
    service.loadCollection('categorias').subscribe((data) => (loaded = data));

    http.expectNone('assets/data/categorias.json');
    expect(loaded).toEqual(saved);
  });

  it('persists reservations linked to their consumer and offer', () => {
    const reservation = {
      id: 'RES002',
      consumidorId: 'PER001',
      ofertaId: 'OFE001',
      cantidad: 1,
      precioUnitario: 10000,
      fechaReserva: '2026-11-24T10:00:00.000Z',
      codigoReserva: 'ABC124',
      estado: 'pendiente' as const,
    };
    const offer = {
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
      estado: 'publicada' as const,
    };

    service.saveReservation([reservation], [offer]);

    expect(localStorage.getItem('aprovechaya:reservas')).toBe(JSON.stringify([reservation]));
    expect(localStorage.getItem('aprovechaya:ofertas')).toBe(JSON.stringify([offer]));
  });
});
