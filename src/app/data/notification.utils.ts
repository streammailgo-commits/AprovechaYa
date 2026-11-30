import type { NotificacionOferta, Oferta, Preferencia } from './data.models';

export function unreadOfferNotificationCount(
  profileId: string | null,
  preferences: readonly Preferencia[],
  offers: readonly Oferta[],
  notifications: readonly NotificacionOferta[],
): number {
  if (!profileId) {
    return 0;
  }

  const preference = preferences.find((item) => item.perfilId === profileId);
  if (preference?.notificacionesActivas === false) {
    return 0;
  }

  const favoriteOfferIds = new Set(preference?.ofertasFavoritas ?? []);
  const followedEstablishmentIds = new Set(
    preference?.establecimientosFavoritos
      ?? offers
        .filter((offer) => favoriteOfferIds.has(offer.id))
        .map((offer) => offer.establecimientoId),
  );
  const offersById = new Map(offers.map((offer) => [offer.id, offer]));

  return notifications.filter((notification) => {
    const offer = offersById.get(notification.ofertaId);
    return followedEstablishmentIds.has(notification.establecimientoId)
      && offer?.establecimientoId === notification.establecimientoId
      && !notification.leidaPor.includes(profileId);
  }).length;
}
