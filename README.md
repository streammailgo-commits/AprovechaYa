# AprovechaYa

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.3.0.

## Datos locales

Los datos iniciales están en `src/assets/data/` y se copian al paquete web/móvil como archivos JSON. `JsonDataService` los carga con tipos definidos en `src/app/data/data.models.ts`.

Los cambios guardados por la aplicación se almacenan en LocalStorage del dispositivo y prevalecen sobre los JSON iniciales. Este almacenamiento es local a cada navegador o instalación; no sincroniza datos entre usuarios ni dispositivos y no modifica los archivos incluidos en el paquete. Para reiniciar una colección, elimina su clave `aprovechaya:<colección>` del almacenamiento local.

`preferencias.json` empieza vacío; el tipo `Preferencia` define una estructura inicial por perfil con categorías favoritas, ofertas favoritas y notificaciones. La página de ofertas guarda los favoritos en LocalStorage mediante el servicio JSON.

## Navegación de ofertas

La ruta `/main` es la entrada inicial y no requiere inicio de sesión. **Quiero comprar** abre `/ofertas` y **Soy un comercio** abre `/inicio`. El inicio del comercio carga el perfil comerciante, su establecimiento, ofertas y reservas desde `JsonDataService`; sus métricas y tarjetas se calculan con esos JSON y los cambios guardados en LocalStorage. **Publicar nueva oferta** abre `/inicio/ofertas/nueva`, donde el comercio puede elegir una categoría, indicar precios, cantidad y horario, y opcionalmente cargar una imagen JPG o PNG. Cada oferta del panel incluye opciones para editarla en `/inicio/ofertas/editar/:offerId` o eliminarla definitivamente si no tiene reservas asociadas. Los cambios se guardan en `aprovechaya:ofertas` en LocalStorage con el ID del establecimiento asociado. **Entregas** abre `/inicio/entregas`, donde el comercio puede consultar reservas pendientes de sus ofertas y marcarlas como entregadas; el estado completado se guarda en `aprovechaya:reservas`.

La página `/ofertas` obtiene perfiles, categorías, establecimientos, ofertas y preferencias desde `JsonDataService`; la búsqueda y los filtros se generan con esos datos. Al seleccionar una oferta se abre `/ofertas/:offerId`, donde se muestran sus detalles y se puede elegir la cantidad. Al reservar, se guarda una entrada relacionada por `consumidorId` y `ofertaId` en `aprovechaya:reservas` de LocalStorage y se actualiza la disponibilidad en `aprovechaya:ofertas`. La ruta `/reservas` muestra activas e historial; cancelar una reserva guarda su estado y repone las unidades en LocalStorage. Reservar o pulsar **Cómo llegar** abre `/reservas/confirmacion/:reservationId`, con el código de reserva y el resumen del pedido. Si agregas la imagen indicada por `ofertas.json` en `src/assets/images/ofertas/caja.png`, se mostrará en las tarjetas y el detalle.

## Android

Capacitor usa `dist/AprovechaYa/browser` como contenido web. Ejecuta `npm run build` y luego `npm run cap:sync` antes de abrir la carpeta `android` en Android Studio. La APK de depuración se genera en `android/app/build/outputs/apk/debug/app-debug.apk`.

El icono de la aplicación y el favicon web usan `public/icon.svg`. Para regenerar los recursos de Android, ejecuta `npm run assets:android`.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
