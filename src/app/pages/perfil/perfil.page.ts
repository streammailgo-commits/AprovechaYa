import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { JsonDataService } from '../../data/json-data.service';
import { unreadOfferNotificationCount } from '../../data/notification.utils';
import type {
  Consumidor,
  Establecimiento,
  NotificacionOferta,
  Oferta,
  Perfil,
  Preferencia,
  Reserva,
} from '../../data/data.models';
import { NotificationButtonComponent } from '../../shared/notification-button/notification-button.component';

type ProfileType = 'consumidor' | 'comerciante';
type ProfileSection = 'overview' | 'personal' | 'location' | 'notifications' | 'help' | 'establishment';

interface ConsumerForm {
  nombre: string;
  correo: string;
  telefono: string;
  direccion: string;
}

interface NotificationView {
  notification: NotificacionOferta;
  offer: Oferta;
  establishment: Establecimiento;
  unread: boolean;
}

interface EstablishmentForm {
  nombre: string;
  correo: string;
  telefono: string;
  direccion: string;
}

const EMPTY_FORM = {
  nombre: '',
  correo: '',
  telefono: '',
  direccion: '',
};

@Component({
  imports: [NotificationButtonComponent, RouterLink],
  selector: 'app-perfil-page',
  styleUrl: './perfil.page.scss',
  templateUrl: './perfil.page.html',
})
export class PerfilPage {
  private readonly dataService = inject(JsonDataService);
  private readonly route = inject(ActivatedRoute);

  readonly profileType: ProfileType =
    this.route.snapshot.data['profileType'] === 'comerciante' ? 'comerciante' : 'consumidor';
  readonly profileSection: ProfileSection = this.sectionFromRoute();
  readonly isMerchant = computed(() => this.profileType === 'comerciante');
  readonly isConsumerOverview = computed(
    () => !this.isMerchant() && this.profileSection === 'overview',
  );
  readonly isConsumerHelp = computed(
    () => !this.isMerchant() && this.profileSection === 'help',
  );
  readonly isConsumerNotifications = computed(
    () => !this.isMerchant() && this.profileSection === 'notifications',
  );
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly saveNotice = signal<string | null>(null);
  readonly profile = signal<Perfil | null>(null);
  readonly profiles = signal<Perfil[]>([]);
  readonly establishment = signal<Establecimiento | null>(null);
  readonly establishments = signal<Establecimiento[]>([]);
  readonly consumers = signal<Consumidor[]>([]);
  readonly preferences = signal<Preferencia[]>([]);
  readonly reservations = signal<Reserva[]>([]);
  readonly offers = signal<Oferta[]>([]);
  readonly notifications = signal<NotificacionOferta[]>([]);
  readonly notificationsEnabled = signal(true);
  readonly consumerForm = signal<ConsumerForm>({ ...EMPTY_FORM });
  readonly establishmentForm = signal<EstablishmentForm>({ ...EMPTY_FORM });
  readonly displayName = computed(() =>
    this.isMerchant()
      ? this.establishment()?.nombre ?? ''
      : this.profile()?.nombre ?? '',
  );
  readonly returnPath = computed(() => {
    if (this.isMerchant()) {
      return '/inicio';
    }
    return this.isConsumerOverview() ? '/ofertas' : '/perfil';
  });
  readonly productsRescued = computed(() => {
    const profileId = this.profile()?.id;
    if (!profileId) {
      return 0;
    }
    return this.reservations()
      .filter((reservation) => reservation.consumidorId === profileId && reservation.estado !== 'cancelada')
      .reduce((total, reservation) => total + reservation.cantidad, 0);
  });
  readonly moneySaved = computed(() => {
    const profileId = this.profile()?.id;
    if (!profileId) {
      return 0;
    }
    const offersById = new Map(this.offers().map((offer) => [offer.id, offer]));
    return this.reservations()
      .filter((reservation) => reservation.consumidorId === profileId && reservation.estado !== 'cancelada')
      .reduce((total, reservation) => {
        const offer = offersById.get(reservation.ofertaId);
        return total + Math.max(0, (offer?.precioOriginal ?? reservation.precioUnitario) - reservation.precioUnitario)
          * reservation.cantidad;
      }, 0);
  });
  readonly formattedMoneySaved = computed(() =>
    new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0,
    }).format(this.moneySaved()),
  );
  readonly favoriteEstablishmentIds = computed(() => {
    const profileId = this.profile()?.id;
    const preference = this.preferences().find((item) => item.perfilId === profileId);
    if (preference?.establecimientosFavoritos !== undefined) {
      return preference.establecimientosFavoritos;
    }

    const favoriteOffers = new Set(preference?.ofertasFavoritas ?? []);
    return [...new Set(
      this.offers()
        .filter((offer) => favoriteOffers.has(offer.id))
        .map((offer) => offer.establecimientoId),
    )];
  });
  readonly notificationItems = computed<NotificationView[]>(() => {
    const profileId = this.profile()?.id;
    const followed = new Set(this.favoriteEstablishmentIds());
    if (!profileId) {
      return [];
    }

    return this.notifications()
      .flatMap((notification) => {
        const offer = this.offers().find((item) => item.id === notification.ofertaId);
        const establishment = this.establishments().find(
          (item) => item.id === notification.establecimientoId,
        );
        if (
          !offer
          || offer.establecimientoId !== notification.establecimientoId
          || !establishment
          || !followed.has(notification.establecimientoId)
        ) {
          return [];
        }

        return [{
          notification,
          offer,
          establishment,
          unread: !notification.leidaPor.includes(profileId),
        }];
      })
      .sort((left, right) =>
        right.notification.fechaPublicacion.localeCompare(left.notification.fechaPublicacion),
      );
  });
  readonly unreadNotificationCount = computed(() =>
    this.notificationsEnabled()
      ? unreadOfferNotificationCount(
        this.profile()?.id ?? null,
        this.preferences(),
        this.offers(),
        this.notifications(),
      )
      : 0,
  );

  constructor() {
    forkJoin({
      profiles: this.dataService.loadCollection('perfiles'),
      consumers: this.dataService.loadCollection('consumidores'),
      establishments: this.dataService.loadCollection('establecimientos'),
      preferences: this.dataService.loadCollection('preferencias'),
      reservations: this.dataService.loadCollection('reservas'),
      offers: this.dataService.loadCollection('ofertas'),
      notifications: this.dataService.loadCollection('notificaciones'),
    }).subscribe({
      next: (data) => {
        this.consumers.set(data.consumers);
        this.profiles.set(data.profiles);
        this.establishments.set(data.establishments);
        this.preferences.set(data.preferences);
        this.reservations.set(data.reservations);
        this.offers.set(data.offers);
        this.notifications.set(data.notifications);
        const type = this.profileType;
        const profile = data.profiles.find((item) => item.tipo === type) ?? null;
        this.profile.set(profile);

        if (!profile) {
          this.loadError.set(`No encontramos el perfil ${type} para mostrar sus datos.`);
        } else if (type === 'comerciante') {
          const establishment = data.establishments.find((item) => item.perfilId === profile.id) ?? null;
          if (!establishment) {
            this.loadError.set('No encontramos un establecimiento asociado al perfil comerciante.');
          } else {
            this.establishment.set(establishment);
            this.establishmentForm.set({
              nombre: establishment.nombre,
              correo: establishment.correo ?? '',
              telefono: establishment.telefono ?? '',
              direccion: establishment.ubicacion.direccion,
            });
          }
        } else {
          const consumer = data.consumers.find((item) => item.perfilId === profile.id);
          const preferences = data.preferences.find((item) => item.perfilId === profile.id);
          this.consumerForm.set({
            nombre: profile.nombre,
            correo: consumer?.correo ?? '',
            telefono: consumer?.telefono ?? '',
            direccion: consumer?.direccion ?? '',
          });
          this.notificationsEnabled.set(preferences?.notificacionesActivas ?? true);
        }

        this.loading.set(false);
      },
      error: (error: unknown) => {
        console.error('No se pudieron cargar los datos del perfil.', error);
        this.loadError.set('No pudimos cargar el perfil. Intenta actualizar la página.');
        this.loading.set(false);
      },
    });
  }

  updateConsumerField<K extends keyof ConsumerForm>(field: K, event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }

    this.consumerForm.update((current) => ({ ...current, [field]: target.value }));
    this.formError.set(null);
    this.saveNotice.set(null);
  }

  updateEstablishmentField<K extends keyof EstablishmentForm>(field: K, event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }

    this.establishmentForm.update((current) => ({ ...current, [field]: target.value }));
    this.formError.set(null);
    this.saveNotice.set(null);
  }

  formatNotificationDate(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return 'Fecha no disponible';
    }

    return new Intl.DateTimeFormat('es-CO', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  }

  saveProfile(event?: Event): void {
    event?.preventDefault();
    if (this.loading() || this.saving() || this.loadError()) {
      return;
    }

    if (this.isMerchant()) {
      this.saveEstablishment();
    } else {
      this.saveConsumer();
    }
  }

  markNotificationRead(notificationId: string): void {
    const profileId = this.profile()?.id;
    const notification = this.notificationItems().find(
      (item) => item.notification.id === notificationId,
    )?.notification;
    if (!profileId || !notification || notification.leidaPor.includes(profileId)) {
      return;
    }

    const nextNotifications = this.notifications().map((item) =>
      item.id === notificationId
        ? { ...item, leidaPor: [...item.leidaPor, profileId] }
        : item,
    );
    try {
      this.dataService.saveCollection('notificaciones', nextNotifications);
      this.notifications.set(nextNotifications);
    } catch (error: unknown) {
      console.error('No se pudo marcar la notificación como leída.', error);
      this.formError.set('No pudimos actualizar esta notificación.');
    }
  }

  updateNotifications(event: Event): void {
    const target = event.target;
    const profile = this.profile();
    if (!(target instanceof HTMLInputElement) || !profile || this.saving()) {
      return;
    }

    const previousValue = this.notificationsEnabled();
    const nextValue = target.checked;
    const current = this.preferences().find((item) => item.perfilId === profile.id) ?? {
      perfilId: profile.id,
      categoriasFavoritas: [],
      ofertasFavoritas: [],
      establecimientosFavoritos: [],
      notificacionesActivas: previousValue,
    };
    const nextPreferences = [
      ...this.preferences().filter((item) => item.perfilId !== profile.id),
      { ...current, notificacionesActivas: nextValue },
    ];

    this.saving.set(true);
    this.formError.set(null);
    this.saveNotice.set(null);
    try {
      this.dataService.saveCollection('preferencias', nextPreferences);
      this.preferences.set(nextPreferences);
      this.notificationsEnabled.set(nextValue);
      this.saveNotice.set(nextValue
        ? 'Notificaciones activadas.'
        : 'Notificaciones desactivadas.');
    } catch (error: unknown) {
      console.error('No se pudo guardar la preferencia de notificaciones.', error);
      this.notificationsEnabled.set(previousValue);
      target.checked = previousValue;
      this.formError.set('No pudimos guardar esta preferencia. Intenta nuevamente.');
    } finally {
      this.saving.set(false);
    }
  }

  private saveConsumer(): void {
    const profile = this.profile();
    if (!profile) {
      this.formError.set('No encontramos el perfil consumidor para guardar los datos.');
      return;
    }

    const form: ConsumerForm = {
      nombre: this.consumerForm().nombre.trim(),
      correo: this.consumerForm().correo.trim(),
      telefono: this.consumerForm().telefono.trim(),
      direccion: this.consumerForm().direccion.trim(),
    };
    if (this.profileSection === 'personal') {
      if (!form.nombre || !form.correo || !form.telefono) {
        this.formError.set('Completa tu nombre, correo y teléfono.');
        return;
      }
      if (!this.isValidContact(form.correo, form.telefono)) {
        this.formError.set('Revisa que el correo y el teléfono sean válidos.');
        return;
      }
    } else if (!form.direccion) {
      this.formError.set('Completa tu ubicación o dirección de referencia.');
      return;
    }

    const nextConsumers = [
      ...this.consumers().filter((consumer) => consumer.perfilId !== profile.id),
      { perfilId: profile.id, correo: form.correo, telefono: form.telefono, direccion: form.direccion },
    ];
    const previousConsumers = this.consumers();
    const nextProfiles = this.profileSection === 'personal'
      ? this.profileListWithName(profile, form.nombre)
      : this.profiles();
    let consumersSaved = false;
    this.saving.set(true);
    this.formError.set(null);
    this.saveNotice.set(null);
    try {
      this.dataService.saveCollection('consumidores', nextConsumers);
      consumersSaved = true;
      if (this.profileSection === 'personal') {
        this.dataService.saveCollection('perfiles', nextProfiles);
      }
      this.consumers.set(nextConsumers);
      if (this.profileSection === 'personal') {
        this.profiles.set(nextProfiles);
        this.profile.set({ ...profile, nombre: form.nombre });
      }
      this.saveNotice.set(this.profileSection === 'location'
        ? 'Tu ubicación se guardó correctamente.'
        : 'Tus datos personales se guardaron correctamente.');
    } catch (error: unknown) {
      console.error('No se pudieron guardar los datos del consumidor.', error);
      if (consumersSaved && this.profileSection === 'personal') {
        try {
          this.dataService.saveCollection('consumidores', previousConsumers);
        } catch (rollbackError: unknown) {
          console.error('No se pudieron revertir los datos del consumidor después del error.', rollbackError);
        }
      }
      this.formError.set('No pudimos guardar tus datos en este dispositivo. Intenta nuevamente.');
    } finally {
      this.saving.set(false);
    }
  }

  private saveEstablishment(): void {
    const establishment = this.establishment();
    if (!establishment) {
      this.formError.set('No encontramos el establecimiento para guardar los datos.');
      return;
    }

    const form = this.establishmentForm();
    const nombre = form.nombre.trim();
    const correo = form.correo.trim();
    const telefono = form.telefono.trim();
    const direccion = form.direccion.trim();
    if (!nombre || !direccion) {
      this.formError.set('Completa el nombre del establecimiento y su dirección.');
      return;
    }
    if ((correo || telefono) && !this.isValidContact(correo, telefono, true)) {
      this.formError.set('Revisa que el correo y el teléfono del establecimiento sean válidos.');
      return;
    }

    const updatedEstablishment: Establecimiento = {
      ...establishment,
      nombre,
      correo,
      telefono,
      ubicacion: { ...establishment.ubicacion, direccion },
    };
    const establishments = this.establishmentListWith(updatedEstablishment);
    this.saving.set(true);
    this.formError.set(null);
    this.saveNotice.set(null);
    try {
      this.dataService.saveCollection('establecimientos', establishments);
      this.establishment.set(updatedEstablishment);
      this.establishments.set(establishments);
      this.establishmentForm.set({ nombre, correo, telefono, direccion });
      this.saveNotice.set('Los datos del establecimiento se guardaron correctamente.');
    } catch (error: unknown) {
      console.error('No se pudieron guardar los datos del establecimiento.', error);
      this.formError.set('No pudimos guardar los datos en este dispositivo. Intenta nuevamente.');
    } finally {
      this.saving.set(false);
    }
  }

  private isValidContact(correo: string, telefono: string, optional = false): boolean {
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
    const phoneDigits = telefono.replace(/\D/g, '').length;
    return optional
      ? (!correo || validEmail) && (!telefono || phoneDigits >= 7)
      : validEmail && phoneDigits >= 7;
  }

  private sectionFromRoute(): ProfileSection {
    const section = this.route.snapshot.data['profileSection'];
    if (
      section === 'overview'
      || section === 'personal'
      || section === 'location'
      || section === 'notifications'
      || section === 'help'
      || section === 'establishment'
    ) {
      return section;
    }
    return this.profileType === 'comerciante' ? 'establishment' : 'overview';
  }

  private profileListWithName(profile: Perfil, nombre: string): Perfil[] {
    return this.profiles().map((item) => item.id === profile.id ? { ...item, nombre } : item);
  }

  private establishmentListWith(updated: Establecimiento): Establecimiento[] {
    return this.establishments().map((item) => item.id === updated.id ? updated : item);
  }
}
