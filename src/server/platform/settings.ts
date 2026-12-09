// Lo que es igual en todos los ambientes, y por eso no va en el .env (modules/README, «Seguridad
// común»; ADR-003).
export const platformSettings = {
  // El tope del cuerpo de un pedido: 64 KB. Las rutas que reciben más (el borrador de la revisión,
  // las fotos) lo dicen en su diseño.
  bodyLimitBytes: 64 * 1024,
  // La versión de los contratos más vieja que el servidor todavía entiende.
  minContractVersion: 2,
  // 300 pedidos por minuto: de sobra para una persona y corto para un pase robado o un bucle.
  requests: { max: 300, windowMs: 60_000 },
  // Al apagarse espera las lecturas en curso hasta 2 minutos y 25 segundos: el compose le da 2 y
  // medio (stop_grace_period) y quedan unos segundos para cerrar la base.
  shutdownWaitMs: 145_000,
  // Lo que se espera al contenedor de las imágenes: sharp y poppler cortan a los 30 segundos.
  imagesTimeMs: 60_000,
  // El canal en tiempo real (ADR-017): el latido cada 25 s, para que el proxy no lo corte, y lo que
  // puede quedar sin leer en un canal antes de cerrarlo.
  realtime: { beatEveryMs: 25_000, maxPendingBytes: 256 * 1024 },
  // Las tareas de fondo corren cada minuto (lo que quedó sin compras se borra pasado un minuto).
  jobsEveryMs: 60_000,
};
