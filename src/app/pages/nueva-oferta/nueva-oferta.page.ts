import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { JsonDataService } from '../../data/json-data.service';
import type {
  Categoria,
  Establecimiento,
  NotificacionOferta,
  Oferta,
  Perfil,
} from '../../data/data.models';

interface OfertaForm {
  nombre: string;
  descripcion: string;
  categoriaId: string;
  precioOriginal: string;
  precioOferta: string;
  cantidadDisponible: string;
  horaLimiteRecogida: string;
}

const EMPTY_FORM: OfertaForm = {
  nombre: '',
  descripcion: '',
  categoriaId: '',
  precioOriginal: '',
  precioOferta: '',
  cantidadDisponible: '',
  horaLimiteRecogida: '',
};

const MAX_IMAGE_SIZE = 1024 * 1024;

@Component({
  imports: [RouterLink],
  selector: 'app-nueva-oferta-page',
  styleUrl: './nueva-oferta.page.scss',
  templateUrl: './nueva-oferta.page.html',
})
export class NuevaOfertaPage {
  private readonly dataService = inject(JsonDataService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly published = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly imageError = signal<string | null>(null);
  readonly form = signal<OfertaForm>({ ...EMPTY_FORM });
  readonly editingOfferId = signal<string | null>(null);
  readonly categories = signal<Categoria[]>([]);
  readonly offers = signal<Oferta[]>([]);
  readonly notifications = signal<NotificacionOferta[]>([]);
  readonly establishment = signal<Establecimiento | null>(null);
  readonly imagePreview = signal<string | null>(null);
  readonly imagePreviewUnavailable = signal(false);
  readonly isEditing = computed(() => this.editingOfferId() !== null);

  constructor() {
    forkJoin({
      categories: this.dataService.loadCollection('categorias'),
      establishments: this.dataService.loadCollection('establecimientos'),
      offers: this.dataService.loadCollection('ofertas'),
      notifications: this.dataService.loadCollection('notificaciones'),
      profiles: this.dataService.loadCollection('perfiles'),
    }).subscribe({
      next: (data) => {
        this.categories.set(data.categories);
        this.offers.set(data.offers);
        this.notifications.set(data.notifications);
        const merchant = data.profiles.find((profile) => profile.tipo === 'comerciante');
        const establishment = data.establishments.find((item) => item.perfilId === merchant?.id) ?? null;

        if (!merchant) {
          this.loadError.set('No hay un perfil comerciante en perfiles.json para publicar ofertas.');
        } else if (!establishment) {
          this.loadError.set('No encontramos un establecimiento asociado al perfil comerciante.');
        } else if (data.categories.length === 0) {
          this.loadError.set('No hay categorías en categorias.json para clasificar la oferta.');
        } else {
          this.establishment.set(establishment);
          const offerId = this.route.snapshot.paramMap.get('offerId');
          if (offerId) {
            const offer = data.offers.find(
              (item) => item.id === offerId && item.establecimientoId === establishment.id,
            );
            if (!offer) {
              this.loadError.set('No encontramos esta oferta publicada por tu comercio.');
            } else {
              this.editingOfferId.set(offer.id);
              this.form.set({
                nombre: offer.nombre,
                descripcion: offer.descripcion,
                categoriaId: offer.categoriaId,
                precioOriginal: String(offer.precioOriginal),
                precioOferta: String(offer.precioOferta),
                cantidadDisponible: String(offer.cantidadDisponible),
                horaLimiteRecogida: offer.horaLimiteRecogida,
              });
              this.imagePreview.set(offer.imagen || null);
            }
          }
        }

        this.loading.set(false);
      },
      error: (error: unknown) => {
        console.error('No se pudieron cargar los datos para publicar una oferta.', error);
        this.loadError.set('No pudimos cargar el formulario. Intenta actualizar la página.');
        this.loading.set(false);
      },
    });
  }

  updateField<K extends keyof OfertaForm>(field: K, event: Event): void {
    const target = event.target;
    if (
      !(target instanceof HTMLInputElement)
      && !(target instanceof HTMLTextAreaElement)
      && !(target instanceof HTMLSelectElement)
    ) {
      return;
    }

    this.form.update((current) => ({ ...current, [field]: target.value }));
    this.formError.set(null);
  }

  onImageSelected(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }

    const file = target.files?.[0];
    this.imageError.set(null);
    if (!file) {
      return;
    }
    if (file.type !== 'image/jpeg' && file.type !== 'image/png') {
      this.imageError.set('Elige una imagen JPG o PNG.');
      target.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      this.imageError.set('La imagen debe pesar 1 MB o menos.');
      target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.imagePreview.set(reader.result);
        this.imagePreviewUnavailable.set(false);
        this.imageError.set(null);
      } else {
        this.imageError.set('No pudimos leer la imagen. Intenta con otro archivo.');
      }
    };
    reader.onerror = () => {
      console.error('No se pudo leer la imagen seleccionada.', reader.error);
      this.imageError.set('No pudimos leer la imagen. Intenta con otro archivo.');
    };
    reader.readAsDataURL(file);
  }

  removeImage(input: HTMLInputElement): void {
    this.imagePreview.set(null);
    this.imagePreviewUnavailable.set(false);
    this.imageError.set(null);
    input.value = '';
  }

  markImagePreviewUnavailable(): void {
    this.imagePreviewUnavailable.set(true);
  }

  async submitOffer(event?: Event): Promise<void> {
    event?.preventDefault();
    if (this.loading() || this.saving() || this.published() || this.loadError()) {
      return;
    }

    const establishment = this.establishment();
    if (!establishment) {
      this.formError.set('No encontramos el establecimiento para asociar esta oferta.');
      return;
    }

    const form = this.form();
    const name = form.nombre.trim();
    const description = form.descripcion.trim();
    const originalPrice = Number(form.precioOriginal);
    const offerPrice = Number(form.precioOferta);
    const quantity = Number(form.cantidadDisponible);
    const categoryExists = this.categories().some((category) => category.id === form.categoriaId);

    if (!name || !description || !categoryExists) {
      this.formError.set('Completa el nombre, la descripción y una categoría.');
      return;
    }
    if (
      !Number.isFinite(originalPrice)
      || !Number.isFinite(offerPrice)
      || originalPrice <= 0
      || offerPrice <= 0
      || offerPrice >= originalPrice
    ) {
      this.formError.set('El precio reducido debe ser mayor que cero y menor que el precio original.');
      return;
    }
    if (!Number.isInteger(quantity) || quantity <= 0) {
      this.formError.set('La cantidad debe ser un número entero mayor que cero.');
      return;
    }
    if (!/^\d{2}:\d{2}$/.test(form.horaLimiteRecogida)) {
      this.formError.set('Indica una hora límite válida para recoger la oferta.');
      return;
    }

    const editingOfferId = this.editingOfferId();
    const existingOffer = editingOfferId
      ? this.offers().find(
        (offer) => offer.id === editingOfferId && offer.establecimientoId === establishment.id,
      )
      : null;
    if (editingOfferId && !existingOffer) {
      this.formError.set('No encontramos esta oferta de tu comercio para actualizarla.');
      return;
    }

    const offer: Oferta = {
      id: existingOffer?.id ?? this.nextOfferId(),
      establecimientoId: establishment.id,
      categoriaId: form.categoriaId,
      nombre: name,
      descripcion: description,
      precioOriginal: originalPrice,
      precioOferta: offerPrice,
      cantidadDisponible: quantity,
      horaLimiteRecogida: form.horaLimiteRecogida,
      imagen: this.imagePreview() ?? '',
      estado: existingOffer?.estado ?? 'publicada',
    };
    const nextOffers = existingOffer
      ? this.offers().map((current) => current.id === existingOffer.id ? offer : current)
      : [...this.offers(), offer];
    const newNotification: NotificacionOferta | null = existingOffer
      ? null
      : {
        id: this.nextNotificationId(),
        ofertaId: offer.id,
        establecimientoId: establishment.id,
        fechaPublicacion: new Date().toISOString(),
        leidaPor: [],
      };
    const nextNotifications = newNotification
      ? [...this.notifications(), newNotification]
      : this.notifications();

    this.formError.set(null);
    this.saving.set(true);
    let notificationsSaved = false;
    try {
      if (newNotification) {
        this.dataService.saveCollection('notificaciones', nextNotifications);
        notificationsSaved = true;
      }
      this.dataService.saveCollection('ofertas', nextOffers);
      this.offers.set(nextOffers);
      this.notifications.set(nextNotifications);
      this.published.set(true);
    } catch (error: unknown) {
      console.error('No se pudo guardar la oferta en el almacenamiento local.', error);
      if (notificationsSaved) {
        try {
          this.dataService.saveCollection('notificaciones', this.notifications());
        } catch (rollbackError: unknown) {
          console.error('No se pudo revertir la notificación de oferta después del error.', rollbackError);
        }
      }
      this.formError.set('No pudimos guardar la oferta en este dispositivo. Intenta nuevamente.');
      this.saving.set(false);
      return;
    }

    try {
      const navigated = await this.router.navigateByUrl('/inicio');
      if (!navigated) {
        this.formError.set('La oferta se guardó, pero no pudimos regresar al inicio del comercio.');
      }
    } catch (error: unknown) {
      console.error('No se pudo regresar al inicio del comercio después de guardar la oferta.', error);
      this.formError.set('La oferta se guardó, pero no pudimos regresar al inicio del comercio.');
    } finally {
      this.saving.set(false);
    }
  }

  private nextOfferId(): string {
    const lastNumber = this.offers().reduce((highest, offer) => {
      const match = /^OFE(\d+)$/.exec(offer.id);
      return match ? Math.max(highest, Number(match[1])) : highest;
    }, 0);

    return `OFE${String(lastNumber + 1).padStart(3, '0')}`;
  }

  private nextNotificationId(): string {
    const lastNumber = this.notifications().reduce((highest, notification) => {
      const match = /^NOT(\d+)$/.exec(notification.id);
      return match ? Math.max(highest, Number(match[1])) : highest;
    }, 0);

    return `NOT${String(lastNumber + 1).padStart(3, '0')}`;
  }
}
