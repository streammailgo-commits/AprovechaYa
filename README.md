# AprovechaYa

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.3.0.

## Datos locales

Los datos iniciales están en `src/assets/data/` y se copian al paquete web/móvil como archivos JSON. `JsonDataService` los carga con tipos definidos en `src/app/data/data.models.ts`.

Los cambios guardados por la aplicación se almacenan en LocalStorage del dispositivo y prevalecen sobre los JSON iniciales. Este almacenamiento es local a cada navegador o instalación; no sincroniza datos entre usuarios ni dispositivos y no modifica los archivos incluidos en el paquete. Para reiniciar una colección, elimina su clave `aprovechaya:<colección>` del almacenamiento local.

`preferencias.json` empieza vacío; el tipo `Preferencia` define una estructura por perfil con categorías favoritas, ofertas favoritas, establecimientos favoritos y el ajuste de notificaciones. Al marcar una oferta con corazón también se sigue su establecimiento; al quitar el último favorito de ese comercio se deja de seguir.

`consumidores.json` contiene los datos de contacto y ubicación del consumidor asociados por `perfilId`. El módulo `/perfil` presenta su resumen y accesos; `/perfil/datos-personales` y `/perfil/ubicacion` permiten editar sus datos, mientras `/perfil/notificaciones` muestra las ofertas nuevas de los establecimientos favoritos y permite desactivar los avisos. Al publicar una oferta se registra un evento en `notificaciones.json`; el comercio solo aparece en el perfil de consumidores que lo siguen. `/inicio/perfil` conserva el formulario del comercio para editar el nombre, contacto y dirección de su establecimiento. Los cambios se guardan en LocalStorage y prevalecen sobre los JSON iniciales.

## Navegación de ofertas

La ruta `/main` es la entrada inicial y no requiere inicio de sesión. **Quiero comprar** abre `/ofertas` y **Soy un comercio** abre `/inicio`. El inicio del comercio carga el perfil comerciante, su establecimiento, ofertas y reservas desde `JsonDataService`; sus métricas y tarjetas se calculan con esos JSON y los cambios guardados en LocalStorage. **Publicar nueva oferta** abre `/inicio/ofertas/nueva`, donde el comercio puede elegir una categoría, indicar precios, cantidad y horario, y opcionalmente cargar una imagen JPG o PNG. Cada oferta del panel incluye opciones para editarla en `/inicio/ofertas/editar/:offerId` o eliminarla definitivamente si no tiene reservas asociadas. Los cambios se guardan en `aprovechaya:ofertas` en LocalStorage con el ID del establecimiento asociado. **Entregas** abre `/inicio/entregas`, donde el comercio puede consultar reservas pendientes de sus ofertas y marcarlas como entregadas; el estado completado se guarda en `aprovechaya:reservas`.

La página `/ofertas` obtiene perfiles, categorías, establecimientos, ofertas y preferencias desde `JsonDataService`; la búsqueda y los filtros se generan con esos datos. Al seleccionar una oferta se abre `/ofertas/:offerId`, donde se muestran sus detalles y se puede elegir la cantidad. Al reservar, se guarda una entrada relacionada por `consumidorId` y `ofertaId` en `aprovechaya:reservas` de LocalStorage y se actualiza la disponibilidad en `aprovechaya:ofertas`. La ruta `/reservas` muestra activas e historial; cancelar una reserva guarda su estado y repone las unidades en LocalStorage. Reservar o pulsar **Cómo llegar** abre `/reservas/confirmacion/:reservationId`, con el código de reserva y el resumen del pedido. Si agregas la imagen indicada por `ofertas.json` en `src/assets/images/ofertas/caja.png`, se mostrará en las tarjetas y el detalle.

## Android

Capacitor usa `dist/AprovechaYa/browser` como contenido web. Ejecuta `npm run build` y luego `npm run cap:sync` antes de abrir la carpeta `android` en Android Studio. La APK de depuración se genera en `android/app/build/outputs/apk/debug/app-debug.apk`.

El icono de la aplicación y el favicon web usan `public/icon.svg`. Para regenerar los recursos de Android, ejecuta `npm run assets:android`.
