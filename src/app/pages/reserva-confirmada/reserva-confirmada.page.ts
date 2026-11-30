import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { JsonDataService } from '../../data/json-data.service';
import { unreadOfferNotificationCount } from '../../data/notification.utils';
import type {
  Categoria,
  Establecimiento,
  NotificacionOferta,
  Oferta,
  Preferencia,
  Reserva,
} from '../../data/data.models';
import { NotificationButtonComponent } from '../../shared/notification-button/notification-button.component';

@Component({
  imports: [NotificationButtonComponent, RouterLink],
  selector: 'app-reserva-confirmada-page',
  styleUrl: './reserva-confirmada.page.scss',
  templateUrl: './reserva-confirmada.page.html',
})
export class ReservaConfirmadaPage {
  private readonly dataService = inject(JsonDataService);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly imageUnavailable = signal(false);
  readonly offers = signal<Oferta[]>([]);
  readonly reservation = signal<Reserva | null>(null);
  readonly offer = signal<Oferta | null>(null);
  readonly establishment = signal<Establecimiento | null>(null);
  readonly categories = signal<Categoria[]>([]);
  readonly preferences = signal<Preferencia[]>([]);
  readonly notifications = signal<NotificacionOferta[]>([]);

  readonly unreadNotificationCount = computed(() =>
    unreadOfferNotificationCount(
      this.reservation()?.consumidorId ?? null,
      this.preferences(),
      this.offers(),
      this.notifications(),
    ),
  );
  readonly offerTitle = computed(() => {
    const offer = this.offer();
    if (!offer) {
      return 'Oferta no disponible';
    }

    const category = this.categories().find((item) => item.id === offer.categoriaId)?.nombre;
    return category && !offer.nombre.toLocaleLowerCase('es').includes(category.toLocaleLowerCase('es'))
      ? `${offer.nombre} de ${category.toLocaleLowerCase('es')}`
      : offer.nombre;
  });
  readonly heading = computed(() => {
    const status = this.reservation()?.estado;
    if (status === 'cancelada') {
      return 'Esta reserva fue cancelada.';
    }
    if (status === 'completada') {
      return '¡Gracias por rescatar esta oferta!';
    }
    return 'Tu comida ya te está esperando.';
  });
  readonly instruction = computed(() =>
    this.reservation()?.estado === 'pendiente'
      ? 'Presenta este código al recoger tu pedido.'
      : 'Consulta los detalles de tu pedido en tus reservas.',
  );
  readonly quantityLabel = computed(() => {
    const quantity = this.reservation()?.cantidad ?? 0;
    return `${quantity} ${quantity === 1 ? 'unidad' : 'unidades'}`;
  });
  readonly pickupLabel = computed(() => {
    const time = this.offer()?.horaLimiteRecogida;
    return time ? `Hoy, antes de ${time}` : 'Horario por confirmar';
  });

  constructor() {
    const reservationId = this.route.snapshot.paramMap.get('reservationId');
    if (!reservationId) {
      this.loadError.set('No encontramos el identificador de esta reserva.');
      this.loading.set(false);
      return;
    }

    forkJoin({
      reservations: this.dataService.loadCollection('reservas'),
      offers: this.dataService.loadCollection('ofertas'),
      establishments: this.dataService.loadCollection('establecimientos'),
      categories: this.dataService.loadCollection('categorias'),
      preferences: this.dataService.loadCollection('preferencias'),
      notifications: this.dataService.loadCollection('notificaciones'),
    }).subscribe({
      next: (data) => {
        this.categories.set(data.categories);
        this.offers.set(data.offers);
        this.preferences.set(data.preferences);
        this.notifications.set(data.notifications);
        const reservation = data.reservations.find((item) => item.id === reservationId);
        if (!reservation) {
          this.loadError.set('No encontramos esta reserva en este dispositivo.');
          this.loading.set(false);
          return;
        }

        const offer = data.offers.find((item) => item.id === reservation.ofertaId) ?? null;
        this.reservation.set(reservation);
        this.offer.set(offer);
        this.establishment.set(
          offer
            ? data.establishments.find((item) => item.id === offer.establecimientoId) ?? null
            : null,
        );
        this.loading.set(false);
      },
      error: (error: unknown) => {
        console.error('No se pudo cargar la confirmación de la reserva.', error);
        this.loadError.set('No pudimos cargar los detalles de esta reserva. Intenta actualizar la página.');
        this.loading.set(false);
      },
    });
  }

  markImageUnavailable(): void {
    this.imageUnavailable.set(true);
  }
}
