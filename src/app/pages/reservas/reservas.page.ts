import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { JsonDataService } from '../../data/json-data.service';
import { unreadOfferNotificationCount } from '../../data/notification.utils';
import type {
  Establecimiento,
  NotificacionOferta,
  Oferta,
  Preferencia,
  Reserva,
} from '../../data/data.models';
import { NotificationButtonComponent } from '../../shared/notification-button/notification-button.component';

interface ReservaVista {
  reserva: Reserva;
  oferta: Oferta | null;
  establecimiento: Establecimiento | null;
}

@Component({
  imports: [NotificationButtonComponent, RouterLink],
  selector: 'app-reservas-page',
  styleUrl: './reservas.page.scss',
  templateUrl: './reservas.page.html',
})
export class ReservasPage {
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
  readonly selectedTab = signal<'activas' | 'historial'>('activas');
  readonly cancelConfirmationId = signal<string | null>(null);
  readonly unavailableImages = signal(new Set<string>());
  readonly reservations = signal<Reserva[]>([]);
  readonly offers = signal<Oferta[]>([]);
  readonly establishments = signal<Establecimiento[]>([]);
  readonly preferences = signal<Preferencia[]>([]);
  readonly notifications = signal<NotificacionOferta[]>([]);
  readonly consumerId = signal<string | null>(null);

  readonly unreadNotificationCount = computed(() =>
    unreadOfferNotificationCount(this.consumerId(), this.preferences(), this.offers(), this.notifications()),
  );
  readonly reservationViews = computed<ReservaVista[]>(() => {
    const offers = this.offers();
    const establishments = this.establishments();
    const consumerId = this.consumerId();

    return this.reservations()
      .filter((reservation) => reservation.consumidorId === consumerId)
      .map((reservation) => {
        const offer = offers.find((item) => item.id === reservation.ofertaId) ?? null;
        return {
          reserva: reservation,
          oferta: offer,
          establecimiento: offer
            ? establishments.find((item) => item.id === offer.establecimientoId) ?? null
            : null,
        };
      });
  });
  readonly activeReservations = computed(() =>
    this.reservationViews().filter((item) => item.reserva.estado === 'pendiente'),
  );
  readonly historicalReservations = computed(() =>
    this.reservationViews().filter((item) => item.reserva.estado !== 'pendiente'),
  );
  readonly visibleReservations = computed(() =>
    this.selectedTab() === 'activas' ? this.activeReservations() : this.historicalReservations(),
  );

  constructor() {
    forkJoin({
      reservations: this.dataService.loadCollection('reservas'),
      offers: this.dataService.loadCollection('ofertas'),
      establishments: this.dataService.loadCollection('establecimientos'),
      profiles: this.dataService.loadCollection('perfiles'),
      preferences: this.dataService.loadCollection('preferencias'),
      notifications: this.dataService.loadCollection('notificaciones'),
    }).subscribe({
      next: (data) => {
        this.reservations.set(data.reservations);
        this.offers.set(data.offers);
        this.establishments.set(data.establishments);
        this.preferences.set(data.preferences);
        this.notifications.set(data.notifications);
        const consumer = data.profiles.find((profile) => profile.tipo === 'consumidor');
        if (!consumer) {
          this.loadError.set('No hay un perfil consumidor en perfiles.json para mostrar tus reservas.');
        } else {
          this.consumerId.set(consumer.id);
        }
        this.loading.set(false);
      },
      error: (error: unknown) => {
        console.error('No se pudieron cargar las reservas.', error);
        this.loadError.set('No pudimos cargar tus reservas. Intenta actualizar la página.');
        this.loading.set(false);
      },
    });
  }

  selectTab(tab: 'activas' | 'historial'): void {
    this.selectedTab.set(tab);
    this.actionError.set(null);
    this.notice.set(null);
    this.cancelConfirmationId.set(null);
  }

  formatPrice(price: number): string {
    return this.currency.format(price);
  }

  offerTitle(offer: Oferta | null): string {
    if (!offer) {
      return 'Oferta no disponible';
    }

    return offer.nombre;
  }

  merchantLine(item: ReservaVista): string {
    const merchant = item.establecimiento?.nombre ?? 'Comercio local';
    const quantity = `${item.reserva.cantidad} ${item.reserva.cantidad === 1 ? 'unidad' : 'unidades'}`;
    return `${merchant} · ${quantity}`;
  }

  pickupLabel(item: ReservaVista): string {
    const limit = item.oferta?.horaLimiteRecogida;
    return limit ? `Recoge hoy antes de ${limit}` : 'Consulta el horario con el establecimiento';
  }

  statusLabel(reservation: Reserva): string {
    if (reservation.estado === 'cancelada') {
      return 'Reserva cancelada';
    }
    if (reservation.estado === 'completada') {
      return 'Rescate completado';
    }
    return 'Lista para recoger';
  }

  imageUnavailable(reservationId: string): boolean {
    return this.unavailableImages().has(reservationId);
  }

  markImageUnavailable(reservationId: string): void {
    this.unavailableImages.update((current) => new Set(current).add(reservationId));
  }

  requestCancellation(reservationId: string): void {
    this.actionError.set(null);
    this.cancelConfirmationId.set(reservationId);
  }

  dismissCancellation(): void {
    this.cancelConfirmationId.set(null);
  }

  confirmCancellation(reservationId: string): void {
    const reservation = this.reservations().find((item) => item.id === reservationId);
    if (!reservation || reservation.estado !== 'pendiente') {
      this.cancelConfirmationId.set(null);
      return;
    }

    const updatedReservations = this.reservations().map((item) =>
      item.id === reservationId ? { ...item, estado: 'cancelada' as const } : item,
    );
    const updatedOffers = this.offers().map((offer) =>
      offer.id === reservation.ofertaId
        ? { ...offer, cantidadDisponible: offer.cantidadDisponible + reservation.cantidad }
        : offer,
    );

    try {
      this.dataService.saveReservation(updatedReservations, updatedOffers);
      this.reservations.set(updatedReservations);
      this.offers.set(updatedOffers);
      this.cancelConfirmationId.set(null);
      this.notice.set('Reserva cancelada. Las unidades volvieron a estar disponibles.');
      this.actionError.set(null);
    } catch (error: unknown) {
      console.error('No se pudo cancelar la reserva en el almacenamiento local.', error);
      this.actionError.set('No pudimos cancelar la reserva en este dispositivo. Intenta nuevamente.');
    }
  }
}
