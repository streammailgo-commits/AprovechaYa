import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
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
} from '../../data/data.models';
import { NotificationButtonComponent } from '../../shared/notification-button/notification-button.component';

interface OfertaLista extends Oferta {
  nombreEstablecimiento: string;
  direccion: string;
}

@Component({
  imports: [NotificationButtonComponent, RouterLink],
  selector: 'app-ofertas-page',
  styleUrl: './ofertas.page.scss',
  templateUrl: './ofertas.page.html',
})
export class OfertasPage {
  private readonly dataService = inject(JsonDataService);
  private readonly currency = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  });

  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly actionError = signal<string | null>(null);
  readonly categories = signal<Categoria[]>([]);
  readonly offers = signal<Oferta[]>([]);
  readonly establishments = signal<Establecimiento[]>([]);
  readonly profiles = signal<Perfil[]>([]);
  readonly preferences = signal<Preferencia[]>([]);
  readonly notifications = signal<NotificacionOferta[]>([]);
  readonly selectedCategoryId = signal<string | null>(null);
  readonly searchTerm = signal('');
  readonly unavailableImages = signal(new Set<string>());

  readonly displayName = computed(
    () => this.profiles().find((profile) => profile.tipo === 'consumidor')?.nombre.split(' ')[0] ?? '',
  );
  readonly locationLabel = computed(
    () => this.establishments()[0]?.ubicacion.direccion ?? 'Ubicación no disponible',
  );
  readonly favoriteOfferIds = computed(() => {
    const consumer = this.profiles().find((profile) => profile.tipo === 'consumidor');
    return this.preferences().find((preference) => preference.perfilId === consumer?.id)?.ofertasFavoritas ?? [];
  });
  readonly favoriteEstablishmentIds = computed(() => {
    const consumer = this.profiles().find((profile) => profile.tipo === 'consumidor');
    const preference = this.preferences().find((item) => item.perfilId === consumer?.id);
    return preference?.establecimientosFavoritos
      ?? this.establishmentIdsForOffers(preference?.ofertasFavoritas ?? []);
  });
  readonly unreadNotificationCount = computed(() =>
    unreadOfferNotificationCount(
      this.profiles().find((profile) => profile.tipo === 'consumidor')?.id ?? null,
      this.preferences(),
      this.offers(),
      this.notifications(),
    ),
  );
  readonly visibleOffers = computed<OfertaLista[]>(() => {
    const categoryId = this.selectedCategoryId();
    const query = this.searchTerm().trim().toLocaleLowerCase('es');
    const establishments = this.establishments();

    return this.offers()
      .filter((offer) => offer.estado === 'publicada' && offer.cantidadDisponible > 0)
      .filter((offer) => categoryId === null || offer.categoriaId === categoryId)
      .map((offer) => {
        const establishment = establishments.find((item) => item.id === offer.establecimientoId);
        return {
          ...offer,
          nombreEstablecimiento: establishment?.nombre ?? '',
          direccion: establishment?.ubicacion.direccion ?? '',
        };
      })
      .filter((offer) => {
        const searchableText = `${offer.nombre} ${offer.descripcion} ${offer.nombreEstablecimiento}`.toLocaleLowerCase('es');
        return searchableText.includes(query);
      });
  });

  constructor() {
    forkJoin({
      categories: this.dataService.loadCollection('categorias'),
      offers: this.dataService.loadCollection('ofertas'),
      establishments: this.dataService.loadCollection('establecimientos'),
      profiles: this.dataService.loadCollection('perfiles'),
      preferences: this.dataService.loadCollection('preferencias'),
      notifications: this.dataService.loadCollection('notificaciones'),
    }).subscribe({
      next: (data) => {
        this.categories.set(data.categories);
        this.offers.set(data.offers);
        this.establishments.set(data.establishments);
        this.profiles.set(data.profiles);
        this.preferences.set(data.preferences);
        this.notifications.set(data.notifications);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        console.error('No se pudieron cargar los datos de ofertas.', error);
        this.loadError.set('No pudimos cargar las ofertas. Intenta actualizar la página.');
        this.loading.set(false);
      },
    });
  }

  selectCategory(categoryId: string | null): void {
    this.selectedCategoryId.set(categoryId);
  }

  updateSearch(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.searchTerm.set(event.target.value);
    }
  }

  formatPrice(price: number): string {
    return this.currency.format(price);
  }

  discountPercent(offer: Oferta): number {
    return Math.round((1 - offer.precioOferta / offer.precioOriginal) * 100);
  }

  categoryName(categoryId: string): string {
    return this.categories().find((category) => category.id === categoryId)?.nombre ?? 'Sin categoría';
  }

  isFavorite(offerId: string): boolean {
    return this.favoriteOfferIds().includes(offerId);
  }

  toggleFavorite(offerId: string): void {
    const consumer = this.profiles().find((profile) => profile.tipo === 'consumidor');
    if (!consumer) {
      this.loadError.set('No hay un perfil consumidor en perfiles.json para guardar favoritos.');
      return;
    }

    const current = this.preferences().find((preference) => preference.perfilId === consumer.id) ?? {
      perfilId: consumer.id,
      categoriasFavoritas: [],
      ofertasFavoritas: [],
      establecimientosFavoritos: [],
      notificacionesActivas: true,
    };
    const removingFavorite = current.ofertasFavoritas.includes(offerId);
    const favorites = removingFavorite
      ? current.ofertasFavoritas.filter((id) => id !== offerId)
      : [...current.ofertasFavoritas, offerId];
    const offer = this.offers().find((item) => item.id === offerId);
    const followedEstablishments = new Set(
      current.establecimientosFavoritos ?? this.establishmentIdsForOffers(current.ofertasFavoritas),
    );
    if (offer) {
      if (removingFavorite) {
        const hasOtherFavoriteFromEstablishment = favorites.some(
          (favoriteId) => this.offers().some(
            (item) => item.id === favoriteId && item.establecimientoId === offer.establecimientoId,
          ),
        );
        if (!hasOtherFavoriteFromEstablishment) {
          followedEstablishments.delete(offer.establecimientoId);
        }
      } else {
        followedEstablishments.add(offer.establecimientoId);
      }
    }
    const updated: Preferencia = {
      ...current,
      ofertasFavoritas: favorites,
      establecimientosFavoritos: [...followedEstablishments],
    };
    const next = [...this.preferences().filter((preference) => preference.perfilId !== consumer.id), updated];

    try {
      this.dataService.saveCollection('preferencias', next);
      this.preferences.set(next);
      this.actionError.set(null);
    } catch (error: unknown) {
      console.error('No se pudo guardar la preferencia de la oferta.', error);
      this.actionError.set('No pudimos guardar este favorito. Intenta nuevamente.');
    }
  }

  private establishmentIdsForOffers(offerIds: string[]): string[] {
    return [...new Set(
      offerIds.flatMap((id) => {
        const offer = this.offers().find((item) => item.id === id);
        return offer ? [offer.establecimientoId] : [];
      }),
    )];
  }

  markImageUnavailable(offerId: string): void {
    this.unavailableImages.update((current) => new Set(current).add(offerId));
  }

  imageUnavailable(offerId: string): boolean {
    return this.unavailableImages().has(offerId);
  }
}
