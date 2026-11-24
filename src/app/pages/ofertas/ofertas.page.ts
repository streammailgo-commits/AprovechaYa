import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { JsonDataService } from '../../data/json-data.service';
import type { Categoria, Establecimiento, Oferta, Perfil, Preferencia } from '../../data/data.models';

interface OfertaLista extends Oferta {
  nombreEstablecimiento: string;
  direccion: string;
}

@Component({
  imports: [RouterLink],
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
  readonly categories = signal<Categoria[]>([]);
  readonly offers = signal<Oferta[]>([]);
  readonly establishments = signal<Establecimiento[]>([]);
  readonly profiles = signal<Perfil[]>([]);
  readonly preferences = signal<Preferencia[]>([]);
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
    }).subscribe({
      next: (data) => {
        this.categories.set(data.categories);
        this.offers.set(data.offers);
        this.establishments.set(data.establishments);
        this.profiles.set(data.profiles);
        this.preferences.set(data.preferences);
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
      notificacionesActivas: true,
    };
    const favorites = current.ofertasFavoritas.includes(offerId)
      ? current.ofertasFavoritas.filter((id) => id !== offerId)
      : [...current.ofertasFavoritas, offerId];
    const updated: Preferencia = { ...current, ofertasFavoritas: favorites };
    const next = [...this.preferences().filter((preference) => preference.perfilId !== consumer.id), updated];

    this.dataService.saveCollection('preferencias', next);
    this.preferences.set(next);
  }

  markImageUnavailable(offerId: string): void {
    this.unavailableImages.update((current) => new Set(current).add(offerId));
  }

  imageUnavailable(offerId: string): boolean {
    return this.unavailableImages().has(offerId);
  }
}
