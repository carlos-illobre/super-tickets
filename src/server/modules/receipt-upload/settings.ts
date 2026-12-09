// Lo que es igual en todos los ambientes para los tickets en curso (diseño de receipt-upload).
export const uploadSettings = {
  // Lo normalizado de un ticket entra entero en un pedido a la IA (ADR-010): 20 MB.
  maxTicketBytes: 20 * 1024 * 1024,
  // Un ticket que sigue mandándose 2 minutos después de su última parte ya no se manda (R1.4).
  sendTimeoutMs: 120_000,
  // Hasta 2 lecturas a la vez (ADR-003); las demás esperan su turno.
  parallelReads: 2,
  // Un ticket que ya se mandó a leer 3 veces no se vuelve a leer al arrancar: falla.
  maxReadAttempts: 3,
  // Las fotos del almacén que no son de ningún ticket se borran al arrancar si tienen más de una
  // hora: las más nuevas pueden ser de una parte que está llegando.
  orphanFileAgeMs: 60 * 60 * 1000,
  // Los tickets por mail (ADR-013).
  mail: {
    // Un mail de más de 25 MB se tira sin bajarlo.
    maxBytes: 25 * 1024 * 1024,
    // El receptor al que se le cree el resultado de DMARC: Gmail.
    receivedBy: 'mx.google.com',
    // Cada remitente descartado, o cada falla del buzón, se anota una vez por hora como mucho.
    auditEveryMs: 60 * 60 * 1000,
  },
};
