# Plan de desarrollo

La carpeta estaba vacía al iniciar este trabajo. El proyecto se construye con App Router y una sola interfaz responsive en español. Los componentes viven en `src/components`, los módulos en `src/modules`, las rutas en `src/app` y la persistencia, sesión y almacenamiento en `src/server`.

1. **Base y primera etapa funcional.** Configurar Next.js, TypeScript estricto, Tailwind, Prisma y PostgreSQL. Entregar registro, sesión, inicio, catálogo, categorías, favoritos, ajustes básicos y fotos privadas. Verificar el recorrido con dos usuarios y una base real.
2. **Combinaciones e historial.** Usar relaciones de Prisma para outfits, prendas ordenadas y registros por día. Agregar el constructor, ruleta, calendario y estadísticas calculadas a partir del historial. Verificar qué sucede al eliminar prendas u outfits usados.
3. **Sugerencias y perfil.** Incorporar el proveedor meteorológico y un motor determinista que filtre por disponibilidad y puntúe temporada, sensación térmica, lluvia, ocasión y estilo. Incorporar exportación, respaldo y preferencias de perfil.
4. **PWA offline.** Incorporar IndexedDB por usuario, cola de mutaciones con identificadores idempotentes, control de revisiones y resolución explícita de conflictos. Limpiar los datos privados locales al cerrar sesión. Verificar reconexiones, reintentos y dos dispositivos.
5. **Auditoría.** Verificar aislamiento entre cuentas, carga de imágenes, accesibilidad, rendimiento, responsive y la instalación en Android sobre HTTPS.

El modelo usa relaciones por propietario para impedir asociaciones cruzadas, claves aleatorias en fotos, fechas civiles para el historial y borrado en cascada solo donde no elimina referencias históricas relevantes. Los principales riesgos son la disponibilidad de PostgreSQL y S3, la coherencia entre objetos y registros y la sincronización de cambios concurrentes. La primera etapa incluye un almacenamiento privado local para desarrollo y un adaptador S3 para producción.
