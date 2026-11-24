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
});
