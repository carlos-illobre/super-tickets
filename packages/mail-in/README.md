# @carlos-illobre/mail-in

Recibir mails de un buzón y creerles solo a los de un remitente, sin servidor de correo propio:

- `listenMailbox({ connect, maxBytes, onMail, onTooLarge, onError, retry })` (`listener.ts`): una
  conexión IMAP abierta con IDLE (`imapflow`), sin sondear. Al conectar procesa lo que haya en la
  bandeja y después cada mail que avisa el servidor. Mira el tamaño antes de bajar: uno de más de
  `maxBytes` se tira sin bajarlo (`onTooLarge`, con el remitente del sobre). Cada mail, procesado o
  no, va a la Papelera, que se busca por su marca `\Trash` (Gmail le cambia el nombre según el
  idioma); si `onMail` falla, queda en la bandeja para la próxima vuelta. Si la conexión se corta,
  vuelve a conectar con una espera que crece de `retry.firstMs` a `retry.maxMs`. `stop()` corta todo.
- `imapConnection({ host, port?, user, password })` (`imap.ts`): el `connect` de `listenMailbox` para
  un buzón de verdad, por TLS (993) y sin registro.
- `checkMailbox(connect, timeoutMs?)` (`check.ts`): entra y sale, para probar una casilla antes de
  guardarla. `{ ok: true }` o `{ ok: false, problem }`: `rejected` si el servidor rechaza la entrada,
  `unreachable` si no contesta, falla de otra forma o pasan los 20 segundos.
- `verifyMail(raw, { sender, recipient, receivedBy, resolver? })` (`verify.ts`, con `mailauth`), sobre
  el mail crudo y sin abrir sus partes:
  1. un solo remitente en `From`, igual a `sender` (sin distinguir mayúsculas);
  2. la primera `Authentication-Results` es de `receivedBy` y dice `dmarc=pass`;
  3. una firma DKIM válida, de un dominio que es el del remitente o uno de sus padres, que cubre
     `From` y `To` y el cuerpo entero (una con `l=` no vale);
  4. `recipient` está en el `To` o el `Cc` que cubre esa firma.

  Devuelve `{ ok: true, from, messageId }` o `{ ok: false, from, reason }`.
- `readParts(raw, { maxAttachments, maxTextChars })` (`parts.ts`, con `mailparser`): los adjuntos PDF,
  JPEG, PNG y WebP (por sus primeros bytes), los primeros `maxAttachments`, y el texto (o el HTML
  pasado a texto, sin cargar nada de afuera), cortado en `maxTextChars`.
- `@carlos-illobre/mail-in/testing`: armar un mail con adjuntos, firmarlo con una llave DKIM propia
  (con el DNS que la publica) y agregarle lo que escribe quien lo recibe.

Las pruebas usan un doble de la conexión IMAP (`ImapClient`, lo que se usa de `ImapFlow`) y mails
firmados de verdad con una llave de prueba.

## De dónde sale

Nuevo: Ferrebress no recibe mails. Puede usarlo para recibir listas de precios por mail.
