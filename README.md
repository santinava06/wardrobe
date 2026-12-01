# Wardrobe

Armario digital personal para escritorio, tablet y móvil. La primera etapa permite crear una cuenta, guardar prendas con fotos, organizarlas por categorías y consultar favoritos desde una misma cuenta. Las prendas se guardan en PostgreSQL y la app empieza con el armario vacío.

## Desarrollo local

Requiere Node.js 22.12+ o 24+, npm y PostgreSQL. Se puede usar la base del archivo Compose o una instancia propia.

```powershell
Copy-Item .env.example .env
docker compose up -d db
npm ci
npm run db:deploy
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000) y elegí **Crear cuenta**. Para usar PostgreSQL propio, actualizá `DATABASE_URL` antes de aplicar la migración. Las fotos en modo local viven en `.local/images` y se sirven a través de una ruta que verifica la sesión y el propietario.

Para preparar una cuenta de demostración independiente, ejecutá `npm run db:seed:demo`. Usa el correo `demo@wardrobe.local` y la contraseña `WardrobeDemo2026!`. El comando conserva los datos existentes de esa cuenta si ya fue creada. Las prendas, fotos, outfits e historial son ejemplos.

## Producción

Configurá PostgreSQL, HTTPS e `IMAGE_STORAGE=s3` con un bucket privado y credenciales con permisos sobre ese bucket. Las credenciales pueden provenir del entorno o del proveedor de identidad compatible con el SDK. Los parámetros disponibles están en `.env.example`. Aplicá `npm run db:deploy` durante el despliegue y ejecutá `npm run build` y `npm start`. Para conservar una copia completa de los datos, respaldá PostgreSQL junto con el bucket.

La sesión utiliza un token aleatorio cuyo hash se guarda en PostgreSQL. Las fotos se convierten a WebP y se entregan con caché privada deshabilitada. El recorte disponible en esta etapa es cuadrado y centrado. El service worker almacena los archivos de la vista sin conexión, mientras los datos privados se guardan por cuenta en IndexedDB. La instalación en Android debe verificarse desde un despliegue HTTPS.

El calendario permite registrar varios outfits por fecha. Cada registro conserva las prendas asociadas en el momento de guardarlo, incluso si el outfit se edita después. Las estadísticas cuentan registros de uso y muestran también las prendas sin uso. Para registros creados antes de esta función, la migración toma las prendas que tiene el outfit en ese momento. Las prendas y los outfits vinculados al historial solo se pueden eliminar después de quitar esos registros.

Desde Ajustes se puede descargar una copia JSON de hasta 50 MiB con las imágenes y los datos de la cuenta. El archivo no incluye contraseñas ni sesiones. Al restaurar una copia se combinan las categorías por nombre, se agregan las prendas, outfits e historial y se reemplazan el perfil y sus preferencias. Restaurar repetidamente el mismo archivo genera duplicados. La operación valida los datos y guarda las relaciones en una transacción.

El recordatorio de uso se muestra desde las 20:00, como máximo una vez por día y por navegador, cuando Wardrobe está abierto y el dispositivo concedió permiso para notificaciones. La ciudad, los estilos y la unidad de temperatura quedan guardados para el módulo de recomendaciones.

## Sin conexión y sincronización

Al iniciar sesión con conexión, Wardrobe descarga en IndexedDB las categorías, prendas, outfits y sus fotos privadas. Esperá a ver «Sincronizado» antes de desconectarte. El enlace de estado abre la vista local, donde se pueden consultar, crear y editar prendas y outfits con sus fotos. Si se pierde la conexión durante la navegación, el service worker abre esa vista.

Los cambios pendientes se envían en orden al recuperar la conexión mientras la aplicación está abierta. Cada operación tiene un identificador persistente y una versión base. Los reintentos no duplican datos y, si otro dispositivo cambió el mismo elemento, la vista local permite comparar ambas versiones y elegir cuál conservar. Si cambia de nuevo durante la revisión, hay que volver a revisarlo. El indicador muestra los errores y la cantidad de cambios pendientes.

Los datos se guardan por cuenta dentro del almacenamiento del navegador. Al cerrar sesión se bloquea el acceso local y se borra la copia si no hay cambios pendientes. Los cambios pendientes se conservan en ese navegador y se reintentan después de iniciar sesión con la misma cuenta. Borrar el almacenamiento del navegador también borra los cambios pendientes. El modo sin conexión requiere una instalación previa con conexión, IndexedDB, Web Locks y un contexto seguro como HTTPS o localhost. El historial, las categorías y los ajustes se administran con conexión.

## Verificación

```powershell
npm run lint
npm run typecheck
npm test
npm run build
```

[Plan de desarrollo](PLAN.md) con las etapas de outfits, historial, recomendaciones, perfil ampliado y sincronización offline.
