import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { JsonDataService } from '../../data/json-data.service';
import { unreadOfferNotificationCount } from '../../data/notification.utils';
import type {
  Categoria,
  Establecimiento,
  NotificacionOferta,
  Oferta,
  Perfil,
  Preferencia,
  Reserva,
} from '../../data/data.models';
import { NotificationButtonComponent } from '../../shared/notification-button/notification-button.component';

@Component({
  imports: [NotificationButtonComponent, RouterLink],
  selector: 'app-oferta-detalle-page',
  styleUrl: './oferta-detalle.page.scss',
  templateUrl: './oferta-detalle.page.html',
})
export class OfertaDetallePage {
  private readonly dataService = inject(JsonDataService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly currency = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  });

  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly reserveError = signal<string | null>(null);
  readonly loadingImageFailed = signal(false);
  readonly saving = signal(false);
  readonly categories = signal<Categoria[]>([]);
  readonly offers = signal<Oferta[]>([]);
  readonly offer = signal<Oferta | null>(null);
  readonly establishment = signal<Establecimiento | null>(null);
  readonly consumer = signal<Perfil | null>(null);
  readonly reservations = signal<Reserva[]>([]);
  readonly preferences = signal<Preferencia[]>([]);
  readonly notifications = signal<NotificacionOferta[]>([]);
  readonly quantity = signal(1);
  readonly reservation = signal<Reserva | null>(null);

  readonly unreadNotificationCount = computed(() =>
    unreadOfferNotificationCount(this.consumer()?.id ?? null, this.preferences(), this.offers(), this.notifications()),
  );
  readonly totalPrice = computed(() => (this.offer()?.precioOferta ?? 0) * this.quantity());
  readonly title = computed(() => {
    const offer = this.offer();
    if (!offer) {
      return '';
    }

    const category = this.categories().find((item) => item.id === offer.categoriaId)?.nombre;
    return category && !offer.nombre.toLocaleLowerCase('es').includes(category.toLocaleLowerCase('es'))
      ? `${offer.nombre} de ${category.toLocaleLowerCase('es')}`
      : offer.nombre;
  });

  constructor() {
    const offerId = this.route.snapshot.paramMap.get('offerId');
    if (!offerId) {
      this.loadError.set('No encontramos el identificador de esta oferta.');
      this.loading.set(false);
      return;
    }

    forkJoin({
      categories: this.dataService.loadCollection('categorias'),
      offers: this.dataService.loadCollection('ofertas'),
      establishments: this.dataService.loadCollection('establecimientos'),
      profiles: this.dataService.loadCollection('perfiles'),
      reservations: this.dataService.loadCollection('reservas'),
      preferences: this.dataService.loadCollection('preferencias'),
      notifications: this.dataService.loadCollection('notificaciones'),
    }).subscribe({
      next: (data) => {
        this.categories.set(data.categories);
        this.offers.set(data.offers);
        this.reservations.set(data.reservations);
        this.preferences.set(data.preferences);
        this.notifications.set(data.notifications);

        const selectedOffer = data.offers.find((item) => item.id === offerId);
        if (!selectedOffer) {
          this.loadError.set('No encontramos esta oferta. Puede que ya no esté disponible.');
          this.loading.set(false);
          return;
        }

        this.offer.set(selectedOffer);
        this.establishment.set(
          data.establishments.find((item) => item.id === selectedOffer.establecimientoId) ?? null,
        );
        this.consumer.set(data.profiles.find((profile) => profile.tipo === 'consumidor') ?? null);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        console.error('No se pudo cargar el detalle de la oferta.', error);
        this.loadError.set('No pudimos cargar esta oferta. Intenta actualizar la página.');
        this.loading.set(false);
      },
    });
  }

  formatPrice(price: number): string {
    return this.currency.format(price);
  }

  discountPercent(offer: Oferta): number {
    return Math.round((1 - offer.precioOferta / offer.precioOriginal) * 100);
  }

  categoryName(categoryId: string): string {
    return this.categories().find((category) => category.id === categoryId)?.nombre ?? 'Oferta especial';
  }

  decreaseQuantity(): void {
    this.quantity.update((current) => Math.max(1, current - 1));
  }

  increaseQuantity(): void {
    const offer = this.offer();
    if (offer) {
      this.quantity.update((current) => Math.min(offer.cantidadDisponible, current + 1));
    }
  }

  markImageUnavailable(): void {
    this.loadingImageFailed.set(true);
  }

  async reserveOffer(): Promise<void> {
    const offer = this.offer();
    const consumer = this.consumer();
    const quantity = this.quantity();

    if (!offer || this.reservation() || this.saving()) {
      return;
    }
    if (!consumer) {
      this.reserveError.set('No hay un perfil consumidor en perfiles.json para guardar la reserva.');
      return;
    }
    if (quantity < 1 || quantity > offer.cantidadDisponible) {
      this.reserveError.set('La cantidad seleccionada ya no está disponible.');
      return;
    }

    this.reserveError.set(null);
    this.saving.set(true);

    let reservation: Reserva;

    try {
      reservation = {
        id: this.nextReservationId(this.reservations()),
        consumidorId: consumer.id,
        ofertaId: offer.id,
        cantidad: quantity,
        precioUnitario: offer.precioOferta,
        fechaReserva: new Date().toISOString(),
        codigoReserva: this.nextReservationCode(this.reservations()),
        estado: 'pendiente',
      };
      const nextReservations = [...this.reservations(), reservation];
      const updatedOffer: Oferta = {
        ...offer,
        cantidadDisponible: offer.cantidadDisponible - quantity,
      };
      const nextOffers = this.offers().map((item) => item.id === offer.id ? updatedOffer : item);

      this.dataService.saveReservation(nextReservations, nextOffers);
      this.reservations.set(nextReservations);
      this.offers.set(nextOffers);
      this.offer.set(updatedOffer);
      this.reservation.set(reservation);
    } catch (error: unknown) {
      console.error('No se pudo guardar la reserva en el almacenamiento local.', error);
      this.reserveError.set('No pudimos guardar la reserva en este dispositivo. Intenta nuevamente.');
      this.saving.set(false);
      return;
    }

    try {
      const navigated = await this.router.navigateByUrl(`/reservas/confirmacion/${reservation.id}`);
      if (!navigated) {
        this.reserveError.set('Reserva guardada. Puedes verla en la opción Reservas.');
      }
    } catch (error: unknown) {
      console.error('No se pudo abrir la confirmación de reserva.', error);
      this.reserveError.set('Reserva guardada. Puedes verla en la opción Reservas.');
    } finally {
      this.saving.set(false);
    }
  }

  private nextReservationId(reservations: Reserva[]): string {
    const lastNumber = reservations.reduce((highest, reservation) => {
      const match = /^RES(\d+)$/.exec(reservation.id);
      return match ? Math.max(highest, Number(match[1])) : highest;
    }, 0);

    return `RES${String(lastNumber + 1).padStart(3, '0')}`;
  }

  private nextReservationCode(reservations: Reserva[]): string {
    const existingCodes = new Set(reservations.map((item) => item.codigoReserva));
    const start = Date.now() % 10000;

    for (let attempt = 0; attempt < 10000; attempt++) {
      const code = `AY-${String((start + attempt) % 10000).padStart(4, '0')}`;
      if (!existingCodes.has(code)) {
        return code;
      }
    }

    throw new Error('No quedan códigos de reserva disponibles.');
  }
}
