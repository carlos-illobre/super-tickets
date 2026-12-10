# receipt-upload (03 · Cargar un ticket)

Los tickets en curso: sacar las fotos, recibir los mails, leer, guardar solo o dejar para revisar,
los repetidos y la copia chica. Decisiones: ADR-011 (fotos, QR y copias), ADR-013 (mail), ADR-017
(el avance en la pantalla).

## Tablas (esquema `receipt_upload`)

| Tabla | Columnas |
|---|---|
| `pending_receipts` | `id`, `source` (`camera` \| `mail`), `part_count` (las partes reservadas), `last_part_at` (cuándo llegó la última parte, o la reserva: cuenta para pasar a `send-failed`), `state` (`sending` \| `reading` \| `to-review` \| `duplicate` \| `failed` \| `send-failed`), `steps_done` (lista), `failure` (nulo o el motivo), `qr` (`jsonb`, nulo), `draft` (`jsonb`: la compra leída con lo que Carlos ya corrigió, R4.5), `duplicate_of` (nulo: la compra guardada), `replaces` (nulo: la compra que se reemplaza al guardar, R5.4), `reading_id`, `read_attempts` (cuántas veces se mandó a leer), `mail_text` (nulo), `created_at`, `version` |
| `receipt_parts` | `pending_receipt_id`, `position`, `kind` (`image` \| `pdf`), `file_hash` (en el almacén de archivos), `byte_count` (cuánto ocupa normalizada: el tope de 20 MB por ticket), `page_count` |
| `notices` | `id`, `kind` (`saved`; `to-review`, `failed` y `duplicate`, solo de los tickets por mail, que son los que llegan con la aplicación cerrada), `purchase_id` y `summary` (`jsonb`: la cadena, la fecha, el total, cuántos productos y si cierra), los dos solo en `saved`, `created_at`, `seen_at` |
| `mail_seen` | `message_id`, `received_at`: los mails ya tomados, 90 días (ADR-013) |

Las fotos están en el almacén de archivos (`FILES_PATH`), no en la base.

## API (`/api/receipt-upload/…`)

| Ruta | Entra | Sale |
|---|---|---|
| `POST /receipts` | `{ partCount, qrText \| null }` | `{ id, duplicateOf \| null }`: reserva el ticket en `sending`. Si el QR dice que es repetido (R5.2), igual se mandan las partes (hacen falta para «Reemplazar») pero el ticket queda `duplicate` sin leer |
| `PUT /receipts/:id/parts/:position` | cuerpo crudo JPEG (`application/octet-stream`), hasta 2 MB | `204`. Al llegar la última, empieza la lectura (salvo en un repetido). `400 not-a-photo` (no es un JPEG por sus primeros bytes), `422 unreadable` (el contenedor `images` no la pudo abrir), `413 too-large` (2 MB la parte o 20 MB el ticket), `409 not-sending` (el ticket ya no espera partes). Una parte que ya llegó se reemplaza |
| `POST /receipts/:id/retry` | — | `204`: reintenta mandar o leer (R1.4, 02 · R5.2). `409 not-retryable` si fallaron las fotos (no es un ticket, borrosa o cortada: 02 · R5.1, se saca otra o se descarta), `409 not-sending` si no se estaba mandando ni había fallado |
| `PUT /receipts/:id/parts` | `{ partCount, qrText }` y después las partes | `204`. «Sacar otra», en un ticket de la cámara que no se pudo leer: vuelve a «mandándose» con las partes nuevas, se borran las fotos viejas y su lectura queda `discarded` (R2.7). `409 not-failed` si no es un ticket de la cámara que falló |
| `GET /pending` | — | `{ receipts: PendingReceipt[], notices: Notice[] }`: los tickets en curso y los avisos sin ver, resumidos (R2.6); uno para revisar trae su primer motivo (`reason`: R4.1, en el orden de `reviewReasons` de `src/shared/receipt/`); uno que no se pudo leer dice si se puede completar a mano (`canComplete`: se leyó algo de la foto, 02 · R5.1); uno repetido trae la compra guardada como la dice su tarjeta (`duplicate`: `{ purchaseId, store, date, totalCents }`, nulo si ya no está) |
| `POST /notices/seen` | `{ ids }` | `204` |
| `GET /receipts/:id` | — | el ticket para revisar: `{ id, source, partCount, version, draft, toleranceCents }`; la cuenta completa y las etiquetas (R4.2) las arma el celular con `src/shared/receipt/` y la tolerancia vigente. `409 not-to-review` si no está para revisar |
| `GET /receipts/:id/parts/:position` | — | la imagen normalizada (400 a 700 KB), recién cuando Carlos toca «Ver foto», para comparar con zoom; la pantalla la guarda en memoria mientras está abierta. `Cache-Control: private, no-store`: la foto original no queda en el celular (constitución, V) |
| `PUT /receipts/:id/draft` | `{ draft, version }`, hasta 256 KB (`largeJson` de server-kit) | `{ version }`: guarda lo corregido sin guardar la compra (R4.3, R4.5) y avisa por el canal cómo quedó su tarjeta. `409 stale` si otro celular lo cambió desde esa versión, `413 too-large` |
| `POST /receipts/:id/save` | `{ version }` | `{ purchaseId, notice }`: guarda la compra aunque no cierre (R4.4), en la misma transacción que deja el aviso y borra el ticket; después borra las fotos y avisa por el canal. `422 missing` con `missing` (`store`, `date`, `totalCents`, `amounts`: qué falta, R4.4), `409 stale` si lo que se ve no es la última versión; `409 duplicate` con `duplicateOf` si con lo corregido resulta repetido (R5.7): no se guarda y el ticket queda `duplicate`, con lo corregido |
| `POST /receipts/:id/manual` | — | `204`, «Completar a mano»: pasa a `to-review` con lo leído, que ya trae lo que falta vacío y marcado «sin leer» (02 · R5.1; E23). Conserva `failure`, que es lo que lo distingue: su motivo es «lectura incompleta» (R4.1). `409 nothing-read` si de la foto no se leyó nada, `409 not-failed` si no está fallido |
| `GET /receipts/:id/duplicate` | — | `{ id, read, previous, next }`: la compra guardada (`previous`: comercio, sucursal, fecha y hora, número, total, cuántos productos; nula si ya no está) y el ticket nuevo (`next`) lado a lado (R5.3). Sin leer (`read: false`), el nuevo es lo que dice el QR, con el comercio de la compra guardada (mismo CUIT). `409 not-duplicate` si no es repetido |
| `POST /receipts/:id/replace` | — | `204`, «Reemplazar» (R5.4): sigue con el nuevo y anota en `replaces` la compra que reemplaza. Sin leer, se lee ahora y termina como cualquier lectura; ya leído, se guarda solo si cierra o queda para revisar. La compra anterior se borra en la misma transacción en que se guarda la nueva, nunca antes (E25, E26); si al terminar de leer resulta repetido de otra compra, vuelve a `duplicate`. `409 not-duplicate` si no es repetido |
| `DELETE /receipts/:id` | — | «Descartar» y «Descartar el nuevo» (R2.8, R4.6, R5.5); `409 reading` mientras se lee |
| `GET /api/realtime?topics=receipt-upload` | — | el canal SSE mientras se lee (ADR-017) |

## Eventos

No publica eventos de módulo. Por el canal en tiempo real, en el tema `receipt-upload`, manda cada
ticket que cambia como lo ve Inicio (`{ receipt }`, con su estado y sus pasos), el que ya no está en
curso (`{ removed }`) y el aviso de uno que se guardó solo (`{ notice }`) (contrato `receiptChanged`);
«cambiaron las compras» se suma con las pantallas que las muestran. El canal lo pide el marco
(`useReceiptChannel`) mientras algún ticket se manda o se lee, así el aviso llega en cualquier
pantalla (R2.3, E09). Llama a `purchases.save(…)`, que abre la transacción, y escribe en ella el
aviso y el fin del ticket en curso.

## El camino de un ticket (`rules.ts`)

1. **Cámara:** `POST /receipts` con el texto del QR. El servidor lo interpreta (`src/shared/fiscal-qr/`)
   y busca el repetido por CUIT y número (`purchases.findDuplicate`); si lo es, el ticket queda
   `duplicate` sin leer (R5.2). Las partes llegan una a una, pasan por `images.normalize` y van al
   almacén. La dirección de la AFIP que trae el QR se lee como texto y **nunca se visita**. Un ticket
   que sigue `sending` 2 minutos después de su última parte recibida pasa a `send-failed` (R1.4).
2. **Mail:** el adaptador del buzón entrega cada mail verificado (ADR-013); R3.3 decide los tickets
   (cada PDF, o cada imagen, o el texto); cada uno es un ticket `source: 'mail'`. **Un PDF de más de
   20 páginas** (lo cuenta `pdfinfo` en el contenedor `images`, ADR-011) no se manda a leer: el
   ticket queda `failed` (`too-long`) con «No se pudo leer: el PDF tiene más de 20 páginas; mandá solo
   las páginas del ticket» y «Descartar» (03 · R3.7), sin costo. Lo mismo un PDF de más de 20 MB, que
   no entra en un pedido a la IA (`too-large`: «No se pudo leer: el PDF pesa más de 20 MB; mandá solo
   las páginas del ticket»). Una imagen o un PDF que el contenedor no puede abrir, o un mail sin
   adjuntos ni texto, quedan `not-a-receipt` sin leerse. Cada ticket se crea ya `reading` (o
   `failed`) en la misma transacción que anota el `Message-ID` en `mail_seen` (`mail-tickets.ts`);
   una tarea de cada minuto borra los de más de 90 días.
3. **Leer** (tarea en segundo plano, una a la vez por ticket, hasta 2 lecturas en paralelo dentro de
   la cola de ADR-003; al lector van las fotos, el PDF entero o el texto del mail): `receiptReader.read(…)`, con los pasos al canal. Cada ticket sigue solo
   (R2.2): la tarea no depende de la aplicación. Cada envío a leer suma `read_attempts`.
4. **Al terminar:** sin comercio, fecha o total, con marcas, con fecha dudosa, sin CUIT y sin comercio
   sin CUIT del mismo nombre, o con el QR corrigiendo algo → `to-review` (R4.1). Si es repetido →
   `duplicate` (R5.1), con `duplicate_of`: se busca antes que lo demás, porque un ticket ya cargado no
   se revisa; sin número hacen falta la fecha y el total para saberlo. Si cierra → guardar solo (R2.3): en una transacción, `purchases.save` (que
   crea comercio, sucursal y productos, y vuelve a buscar el repetido con el candado de guardar), las
   copias (`images.copy` de cada foto o de cada página del PDF, que abre `images.pdfPages`; la de un
   ticket que vino en el texto de un mail es ese texto; armadas **antes** de abrir la transacción,
   para no tenerla abierta mientras trabaja `images`), el aviso `saved` y el fin de la lectura; después se borran las partes (R6.1).
   Si falla → `failed` con su motivo (02 · R5).
5. **Reemplazar:** el ticket nuevo se lee si hace falta y se guarda como siempre; la compra anterior se
   borra en la misma transacción en que la nueva queda guardada, **primero guardar la nueva y después
   borrar la anterior**: así sus productos, comercio y sucursal siguen teniendo compras y conservan
   nombres y uniones (R5.4; E37). Si la lectura falla o se descarta, la anterior no se toca.
6. **Al arrancar el servidor:** los tickets que quedaron `reading` vuelven a leerse (la versión nueva
   no pierde un ticket, 00 · R1.5), salvo que ya se hayan mandado a leer 3 veces: esos pasan a
   `failed` («la IA no responde»), así un ticket que tumba el servidor no se paga en cada arranque.
   Los `sending` pasan a `send-failed`. Las fotos del almacén que no son de ningún ticket en curso
   (quedaron de un corte entre la base y el disco) se borran.

## Pantallas

- **1 · La cámara (`camera/`: `useCamera`, con `state.ts`):** estados `opening`, `aiming`, `taken` (una foto,
  R1.2), `parts` (R1.6), `sending`, `denied` (sin permiso de cámara). Acciones: `take()`,
  `retake(position?)`, `addPart()`, `removePart(position)`, `read()`, `cancel()`. Al sacar, busca el
  QR y achica (`packages/camera`). `read()` vuelve a Inicio enseguida (R2.1) y manda las partes en
  segundo plano, de a una; con la aplicación oculta la parte que ya salió termina y no empieza
  ninguna nueva hasta volver a la vista (00 · R3.7; ADR-017). Si se corta, el ticket queda
  `send-failed` con las fotos en memoria y ofrece «Reintentar» y «Descartar» (R1.4). **Si la
  aplicación se cierra a mitad del envío, las fotos se pierden** (viven solo en la memoria: nunca se
  guardan en el celular): al abrirla de nuevo, ese ticket `send-failed` ofrece solo «Descartar», con
  «Sacá las fotos de nuevo». La aplicación sabe cuál es cuál porque guarda en memoria qué tickets
  tienen sus fotos. **Hasta 20 fotos por ticket** (03 · R1.3): al llegar a 20, «Agregar otra parte»
  se apaga y dice «Un ticket puede tener hasta 20 fotos». Las miniaturas de la lista de partes son de
  la memoria del celular, no se piden al servidor.
- **2 · Los tickets en curso (`usePendingReceipts`):** la lista de Inicio, el más nuevo arriba, con
  los tres pasos (R2.9) y las acciones de cada estado: `retry`, `takeAnother`, `completeManually`,
  `discard` (con la confirmación de 00 · R3.6), `review`, `openDuplicate`. Abre y cierra el canal según
  ADR-017.
- **3 · Revisar (`useReview`, con `state.ts`):** la cuenta de arriba (Productos, Descuentos, Calculado,
  Total leído, diferencia), las etiquetas con el lugar al que llevan, los datos y renglones con lo
  marcado, y «Ver foto», que recién entonces pide las fotos, con zoom. Cada cambio recalcula en el
  celular con `src/shared/receipt/` (se ve enseguida si cierra, R4.3) y se guarda en el borrador
  (`PUT /draft`) al tocar «Listo» en su hoja, no con cada tecla, con «Deshacer» (00 · R3.5). Lo que
  Carlos corrige pierde sus marcas de lectura («sin leer», «según el QR»); los controles se vuelven a
  hacer. Si otro celular cambió el borrador, se trae como quedó; si no se pudo guardar, vuelve a como
  estaba. Acciones: `edit(field, value)`,
  `addLine()`, `removeLine(i)`, `addDiscount()`, `goTo(flag)`, el comercio (`useStorePicker`: tocarlo pide
  `GET /api/stores/choices` y muestra la lista con el elegido tildado; elegir uno deja su `storeId` y
  su nombre y CUIT en el borrador; un ticket sin CUIT también ofrece «Comercio nuevo, sin CUIT», que
  deja el nombre escrito sin `storeId`: el comercio se crea al guardar, 05 · R1.4)
  y, al pie (`useFinish`), `save()` y `discard()`. «Guardar» espera a que llegue lo último corregido
  y guarda sobre esa versión; si falta algo (`missingToSave` de `src/shared/receipt/`) no lo manda y
  lo dice al pie («Falta la fecha · Faltan importes») hasta que se completa. Guardado, muestra el
  aviso de guardado y vuelve a donde estaba; si resultó repetido (R5.7), la pantalla Repetido ocupa
  el lugar de la revisión. «Descartar» pide la confirmación de R4.6. Los importes
  también hacen falta para guardar, porque la compra no admite renglones ni descuentos sin importe.
  Sin conexión se mira, pero «Guardar» y «Descartar» están apagados (R4.7).
- **4 · Repetido (`useDuplicate`):** la compra guardada y el ticket nuevo lado a lado (comercio,
  sucursal, fecha, número, total; lo que difiere, resaltado; lo que el nuevo todavía no tiene,
  «todavía sin leer»); `seePrevious()` abre la compra guardada, y `replace()` y `discardNew()` son
  la confirmación (00 · R3.6): eligen y vuelven a donde estaba con los tickets en curso al día. Si la
  compra guardada ya no está, lo dice. Sin conexión se mira, pero no se elige. La tarjeta de un
  repetido dice «Repetido: comercio · fecha · total» de la compra guardada y abre esta pantalla.
- **El aviso de guardado** (R2.3, R2.6; `notices.ts`): los avisos sin ver llegan con Inicio, con
  los tickets en curso o por el canal; cada uno se muestra una sola vez, 8 segundos, y después se
  marca visto (`POST /notices/seen`). Uno solo guardado dice qué se guardó, con «Ver», que abre la
  compra; varios juntos, cuántos de cada clase, sin «Ver»: «Se guardaron 2 tickets · 1 para
  revisar», «Se guardó 1 ticket · 1 repetido · 2 no se pudieron leer»; sin ninguno guardado, cuántos
  llegaron: «Llegó 1 ticket por mail · 1 para revisar» (R2.6, R3.4). Un ticket por mail que no es un
  ticket dice «No se pudo leer este ticket: el mail no trae un ticket», con «Descartar» (R3.6).

## Cuentas

- La cuenta de la revisión y los controles: `src/shared/receipt/` (los mismos que en el servidor; ver
  receipt-reader).
- El repetido (R5.1): por CUIT y número; sin número, CUIT + fecha + hora + total; sin CUIT, el
  comercio (`purchases.findDuplicate`).
- Qué es un ticket en un mail (R3.3): `rules.ts` del módulo, sobre la lista de adjuntos.

## Seguridad

- **Datos:** las fotos de los tickets en curso (pueden mostrar datos de Carlos: se borran al guardar o
  descartar, 03 · R6.1) y lo leído.
- **Quién:** todo con sesión, salvo el buzón, que es del servidor.
- **Entrada de afuera:**
  - **Fotos:** tope de 2 MB por parte, de 20 partes (03 · R1.3) y de 20 MB normalizados por ticket
    (lo que entra en un pedido a la IA, ADR-010); el servidor rechaza una parte 21 aunque la
    aplicación ya no la deje sacar; el tipo se mira por sus primeros bytes; nunca las abre el
    servidor: van al contenedor `images` aislado (ADR-011). El texto del QR, hasta 512 caracteres, se
    vuelve a interpretar en el servidor y su dirección nunca se visita.
  - **Mails:** solo los que pasan la verificación de ADR-013 (DKIM alineado con la dirección de
    Carlos); los demás se borran sin abrir sus adjuntos ni leerlos (R3.2), y quedan en la auditoría
    (`mail-discarded`, con el remitente y el motivo: `sender`, `receiver`, `signature`, `recipient` o
    `too-large`) una vez por hora por remitente; las fallas del buzón (`mailbox-failed`), una por hora.
    El buzón es un puerto (`Mailbox`, en `mail.ts`: `listen(account, handlers)` devuelve `{ stop }`)
    que conecta main.ts con el adaptador de IMAP (`src/server/adapters/mailbox/imap/`). Escucha solo
    si `settings.mailbox()` da una cuenta completa (lo guardado en Configuración o el `.env`,
    ADR-018); con `settings.onMailboxChange` corta la conexión que tenía y abre otra con los datos
    nuevos, o ninguna si quedaron incompletos (08 · R7.7). La verificación usa las direcciones de la
    cuenta con la que se abrió esa conexión. Tope de 25 MB por mail y de
    10 adjuntos; solo PDF, JPEG, PNG y WebP; el texto, como texto plano (el HTML se pasa a texto, sin
    cargar nada externo), hasta 50.000 caracteres: un ticket entra de sobra, y un boletín reenviado
    sin adjuntos no se convierte en una lectura cara.
  - **El borrador:** se valida con el contrato y con los mismos topes que una compra.
- **Secretos:** la contraseña de aplicación del buzón, solo en el servidor: sellada en la base o en
  el `.env` (`MAILBOX_PASSWORD`), nunca en una respuesta ni en la auditoría (ADR-018).
