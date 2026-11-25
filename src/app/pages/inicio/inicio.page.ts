import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { JsonDataService } from '../../data/json-data.service';
import type { Establecimiento, Oferta, Perfil, Reserva } from '../../data/data.models';

@Component({
  imports: [RouterLink],
  selector: 'app-inicio-page',
  styleUrl: './inicio.page.scss',
  templateUrl: './inicio.page.html',
})
export class InicioPage {
  private readonly dataService = inject(JsonDataService);
  private readonly currency = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  });

  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly actionError = signal<string | null>(null);
  readonly actionNotice = signal<string | null>(null);
  readonly deleteConfirmationId = signal<string | null>(null);
  readonly profiles = signal<Perfil[]>([]);
  readonly establishments = signal<Establecimiento[]>([]);
  readonly offers = signal<Oferta[]>([]);
  readonly reservations = signal<Reserva[]>([]);
  readonly unavailableImages = signal(new Set<string>());

  readonly merchant = computed(() => this.profiles().find((profile) => profile.tipo === 'comerciante') ?? null);
  readonly establishment = computed(() => {
    const merchant = this.merchant();
    return this.establishments().find((item) => item.perfilId === merchant?.id) ?? null;
  });
  readonly merchantOffers = computed(() => {
    const establishmentId = this.establishment()?.id;
    if (!establishmentId) {
      return [];
    }

    return this.offers().filter(
      (offer) => offer.establecimientoId === establishmentId && offer.estado === 'publicada',
    );
  });
  readonly activeOfferCount = computed(
    () => this.merchantOffers().filter((offer) => offer.cantidadDisponible > 0).length,
  );
  readonly pendingDeliveryCount = computed(() => {
    const merchantOfferIds = new Set(this.merchantOffers().map((offer) => offer.id));
    return this.reservations().filter(
      (reservation) => reservation.estado === 'pendiente' && merchantOfferIds.has(reservation.ofertaId),
    ).length;
  });

  constructor() {
    forkJoin({
      profiles: this.dataService.loadCollection('perfiles'),
      establishments: this.dataService.loadCollection('establecimientos'),
      offers: this.dataService.loadCollection('ofertas'),
      reservations: this.dataService.loadCollection('reservas'),
    }).subscribe({
      next: (data) => {
        this.profiles.set(data.profiles);
        this.establishments.set(data.establishments);
        this.offers.set(data.offers);
        this.reservations.set(data.reservations);

        if (!this.merchant()) {
          this.loadError.set('No hay un perfil comerciante en perfiles.json para mostrar el inicio.');
        } else if (!this.establishment()) {
          this.loadError.set('No encontramos un establecimiento asociado al perfil comerciante.');
        }

        this.loading.set(false);
      },
      error: (error: unknown) => {
        console.error('No se pudieron cargar los datos del comercio.', error);
        this.loadError.set('No pudimos cargar el inicio del comercio. Intenta actualizar la página.');
        this.loading.set(false);
      },
    });
  }

  greeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) {
      return 'Buenos días';
    }
    return hour < 19 ? 'Buenas tardes' : 'Buenas noches';
  }

  formatPrice(price: number): string {
    return this.currency.format(price);
  }

  offerStatus(offer: Oferta): string {
    return offer.cantidadDisponible > 0 ? 'Activa' : 'Agotada';
  }

  imageUnavailable(offerId: string): boolean {
    return this.unavailableImages().has(offerId);
  }

  markImageUnavailable(offerId: string): void {
    this.unavailableImages.update((current) => new Set(current).add(offerId));
  }

  offerHasReservations(offerId: string): boolean {
    return this.reservations().some((reservation) => reservation.ofertaId === offerId);
  }

  requestOfferDeletion(offerId: string): void {
    this.actionNotice.set(null);
    this.actionError.set(null);
    if (!this.merchantOffers().some((offer) => offer.id === offerId)) {
      this.actionError.set('No encontramos esta oferta publicada por tu comercio.');
      this.deleteConfirmationId.set(null);
      return;
    }
    if (this.offerHasReservations(offerId)) {
      this.actionError.set('No se puede eliminar esta oferta porque tiene reservas asociadas. Conservamos el historial del pedido.');
      this.deleteConfirmationId.set(null);
      return;
    }

    this.deleteConfirmationId.set(offerId);
  }

  dismissOfferDeletion(): void {
    this.deleteConfirmationId.set(null);
  }

  confirmOfferDeletion(offerId: string): void {
    const offer = this.merchantOffers().find((item) => item.id === offerId);
    if (!offer) {
      this.deleteConfirmationId.set(null);
      this.actionError.set('No encontramos esta oferta publicada por tu comercio.');
      return;
    }
    if (this.offerHasReservations(offerId)) {
      this.actionError.set('No se puede eliminar esta oferta porque tiene reservas asociadas. Conservamos el historial del pedido.');
      this.deleteConfirmationId.set(null);
      return;
    }

    const updatedOffers = this.offers().filter((item) => item.id !== offerId);
    try {
      this.dataService.saveCollection('ofertas', updatedOffers);
      this.offers.set(updatedOffers);
      this.deleteConfirmationId.set(null);
      this.actionNotice.set('Oferta eliminada correctamente.');
      this.actionError.set(null);
    } catch (error: unknown) {
      console.error('No se pudo eliminar la oferta del almacenamiento local.', error);
      this.actionError.set('No pudimos eliminar la oferta en este dispositivo. Intenta nuevamente.');
    }
  }
}
