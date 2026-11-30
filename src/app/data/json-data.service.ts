import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { forkJoin, Observable, of } from 'rxjs';
import type { DatosAplicacion, Oferta, Reserva } from './data.models';

type Coleccion = keyof DatosAplicacion;

@Injectable({ providedIn: 'root' })
export class JsonDataService {
  private readonly http = inject(HttpClient);
  private readonly storagePrefix = 'aprovechaya:';

  loadAll(): Observable<DatosAplicacion> {
    return forkJoin({
      perfiles: this.loadCollection('perfiles'),
      consumidores: this.loadCollection('consumidores'),
      establecimientos: this.loadCollection('establecimientos'),
      categorias: this.loadCollection('categorias'),
      ofertas: this.loadCollection('ofertas'),
      reservas: this.loadCollection('reservas'),
      preferencias: this.loadCollection('preferencias'),
      notificaciones: this.loadCollection('notificaciones'),
    });
  }

  loadCollection<K extends Coleccion>(collection: K): Observable<DatosAplicacion[K]> {
    const stored = this.readStoredCollection(collection);
    if (stored !== null) {
      return of(stored);
    }

    return this.http.get<DatosAplicacion[K]>(`assets/data/${collection}.json`);
  }

  saveCollection<K extends Coleccion>(collection: K, data: DatosAplicacion[K]): void {
    if (typeof localStorage === 'undefined') {
      throw new Error('El almacenamiento local no está disponible en este entorno.');
    }

    localStorage.setItem(`${this.storagePrefix}${collection}`, JSON.stringify(data));
  }

  saveReservation(reservations: Reserva[], offers: Oferta[]): void {
    this.saveCollection('reservas', reservations);
    this.saveCollection('ofertas', offers);
  }

  private readStoredCollection<K extends Coleccion>(collection: K): DatosAplicacion[K] | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }

    const stored = localStorage.getItem(`${this.storagePrefix}${collection}`);
    if (stored === null) {
      return null;
    }

    try {
      return JSON.parse(stored) as DatosAplicacion[K];
    } catch (error) {
      throw new Error(`No se pudo leer la colección local "${collection}".`, { cause: error });
    }
  }
}
