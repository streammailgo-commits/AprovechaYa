import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { JsonDataService } from '../../data/json-data.service';
import type { Categoria, Establecimiento, Oferta, Perfil, Reserva } from '../../data/data.models';

interface EntregaVista {
  reserva: Reserva;
  oferta: Oferta;
  cliente: Perfil | null;
}

@Component({
  imports: [RouterLink],
  selector: 'app-entregas-page',
  styleUrl: './entregas.page.scss',
  templateUrl: './entregas.page.html',
})
export class EntregasPage {
  private readonly dataService = inject(JsonDataService);
  private readonly currency = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  });

  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly actionError = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly selectedTab = signal<'pendientes' | 'completadas'>('pendientes');
  readonly categories = signal<Categoria[]>([]);
  readonly offers = signal<Oferta[]>([]);
  readonly reservations = signal<Reserva[]>([]);
  readonly profiles = signal<Perfil[]>([]);
  readonly establishment = signal<Establecimiento | null>(null);

  readonly deliveries = computed<EntregaVista[]>(() => {
    const establishmentId = this.establishment()?.id;
    if (!establishmentId) {
      return [];
    }

    const offersById = new Map(
      this.offers()
        .filter((offer) => offer.establecimientoId === establishmentId)
        .map((offer) => [offer.id, offer]),
    );

    return this.reservations()
      .filter((reservation) => reservation.estado === 'pendiente' || reservation.estado === 'completada')
      .flatMap((reserva) => {
        const oferta = offersById.get(reserva.ofertaId);
        if (!oferta) {
          return [];
        }

        return [{
          reserva,
          oferta,
          cliente: this.profiles().find((profile) => profile.id === reserva.consumidorId) ?? null,
        }];
      })
      .sort((first, second) =>
        new Date(second.reserva.fechaReserva).getTime() - new Date(first.reserva.fechaReserva).getTime(),
      );
  });
  readonly pendingDeliveries = computed(() =>
    this.deliveries().filter((item) => item.reserva.estado === 'pendiente'),
  );
  readonly completedDeliveries = computed(() =>
    this.deliveries().filter((item) => item.reserva.estado === 'completada'),
  );
  readonly visibleDeliveries = computed(() =>
    this.selectedTab() === 'pendientes' ? this.pendingDeliveries() : this.completedDeliveries(),
  );

  constructor() {
    forkJoin({
      categories: this.dataService.loadCollection('categorias'),
      establishments: this.dataService.loadCollection('establecimientos'),
      offers: this.dataService.loadCollection('ofertas'),
      profiles: this.dataService.loadCollection('perfiles'),
      reservations: this.dataService.loadCollection('reservas'),
    }).subscribe({
      next: (data) => {
        this.categories.set(data.categories);
        this.offers.set(data.offers);
        this.profiles.set(data.profiles);
        this.reservations.set(data.reservations);

        const merchant = data.profiles.find((profile) => profile.tipo === 'comerciante');
        const establishment = data.establishments.find((item) => item.perfilId === merchant?.id) ?? null;
        if (!merchant) {
          this.loadError.set('No hay un perfil comerciante en perfiles.json para mostrar las entregas.');
        } else if (!establishment) {
          this.loadError.set('No encontramos un establecimiento asociado al perfil comerciante.');
        } else {
          this.establishment.set(establishment);
        }

        this.loading.set(false);
      },
      error: (error: unknown) => {
        console.error('No se pudieron cargar las entregas del comercio.', error);
        this.loadError.set('No pudimos cargar las entregas. Intenta actualizar la página.');
        this.loading.set(false);
      },
    });
  }

  selectTab(tab: 'pendientes' | 'completadas'): void {
    this.selectedTab.set(tab);
    this.actionError.set(null);
    this.notice.set(null);
  }

  offerTitle(offer: Oferta): string {
    const category = this.categories().find((item) => item.id === offer.categoriaId)?.nombre;
    if (!category || offer.nombre.toLocaleLowerCase('es').includes(category.toLocaleLowerCase('es'))) {
      return offer.nombre;
    }

    return `${offer.nombre} de ${category.toLocaleLowerCase('es')}`;
  }

  customerLine(item: EntregaVista): string {
    const name = item.cliente?.nombre ?? 'Cliente';
    const quantity = `${item.reserva.cantidad} ${item.reserva.cantidad === 1 ? 'unidad' : 'unidades'}`;
    return `${name} · ${quantity}`;
  }

  formatPrice(price: number): string {
    return this.currency.format(price);
  }

  pickupLabel(offer: Oferta): string {
    const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(offer.horaLimiteRecogida);
    if (!match) {
      return `Recoge antes de las ${offer.horaLimiteRecogida}`;
    }

    const pickupTime = new Date(2000, 0, 1, Number(match[1]), Number(match[2]));
    const formattedTime = new Intl.DateTimeFormat('es-CO', {
      hour: 'numeric',
      minute: '2-digit',
    }).format(pickupTime);
    return `Recoge antes de las ${formattedTime}`;
  }

  markAsDelivered(reservationId: string): void {
    const reservation = this.reservations().find((item) => item.id === reservationId);
    if (!reservation || reservation.estado !== 'pendiente') {
      return;
    }

    const updatedReservations = this.reservations().map((item) =>
      item.id === reservationId ? { ...item, estado: 'completada' as const } : item,
    );

    try {
      this.dataService.saveCollection('reservas', updatedReservations);
      this.reservations.set(updatedReservations);
      this.notice.set('Entrega marcada como completada.');
      this.actionError.set(null);
    } catch (error: unknown) {
      console.error('No se pudo actualizar el estado de la entrega en el almacenamiento local.', error);
      this.actionError.set('No pudimos actualizar esta entrega en el dispositivo. Intenta nuevamente.');
    }
  }
}
