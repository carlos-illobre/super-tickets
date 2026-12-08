# receipt-upload (03 · Cargar un ticket)

Los tickets en curso: sacar las fotos, recibir los mails, leer, guardar solo o dejar para revisar,
los repetidos y la copia chica. Decisiones: ADR-011 (fotos, QR y copias), ADR-013 (mail), ADR-017
(el avance en la pantalla).

## Tablas (esquema `receipt_upload`)

| Tabla | Columnas |
|---|---|
| `pending_receipts` | `id`, `source` (`camera` \| `mail`), `state` (`sending` \| `reading` \| `to-review` \| `duplicate` \| `failed` \| `send-failed`), `steps_done` (lista), `failure` (nulo o el motivo), `qr` (`jsonb`, nulo), `draft` (`jsonb`: la compra leída con lo que Carlos ya corrigió, R4.5), `duplicate_of` (nulo: la compra guardada), `replaces` (nulo: la compra que se reemplaza al guardar, R5.4), `reading_id`, `mail_text` (nulo), `created_at`, `version` |
| `receipt_parts` | `pending_receipt_id`, `position`, `kind` (`image` \| `pdf`), `file_hash` (en el almacén de archivos), `page_count` |
| `notices` | `id`, `kind` (`saved` \| `to-review` \| `failed` \| `duplicate`), `purchase_id`, `summary` (`jsonb`), `created_at`, `seen_at` |
| `mail_seen` | `message_id`, `received_at`: los mails ya tomados, 90 días (ADR-013) |

Las fotos están en el almacén de archivos (`FILES_PATH`), no en la base.

## API (`/api/receipt-upload/…`)

| Ruta | Entra | Sale |
|---|---|---|
| `POST /receipts` | `{ partCount, qrText \| null }` | `{ id }` o `409 duplicate` con la comparación (R5.2): reserva el ticket en `sending` |
| `PUT /receipts/:id/parts/:position` | cuerpo crudo JPEG, hasta 2 MB | `204`. Al llegar la última, empieza la lectura |
| `POST /receipts/:id/retry` | — | reintenta mandar o leer (R1.4, 02 · R5.2) |
| `PUT /receipts/:id/parts` | `{ partCount, qrText }` y después las partes | «Sacar otra»: las fotos nuevas reemplazan a las fallidas (R2.7) |
| `GET /pending` | — | `{ receipts: PendingReceipt[], notices: Notice[] }`: los tickets en curso y los avisos sin ver, resumidos (R2.6) |
| `POST /notices/seen` | `{ ids }` | `204` |
| `GET /receipts/:id` | — | el ticket para revisar: `draft`, `checks` (la cuenta completa y las etiquetas, R4.2), las partes |
| `GET /receipts/:id/parts/:position` | — | la imagen normalizada, para comparar con zoom (`Cache-Control: private, no-store`) |
| `PUT /receipts/:id/draft` | `{ draft, version }` | `{ checks, version }`: guarda lo corregido sin guardar la compra (R4.3, R4.5) |
| `POST /receipts/:id/save` | `{ version }` | `{ purchaseId }`, `422 missing` (qué falta, R4.4) o `409 duplicate` (R5.7) |
| `POST /receipts/:id/manual` | — | «Completar a mano»: pasa a `to-review` con lo leído (02 · R5.1) |
| `POST /receipts/:id/replace` | — | «Reemplazar» (R5.4) |
| `DELETE /receipts/:id` | — | «Descartar» y «Descartar el nuevo» (R2.8, R4.6, R5.5) |
| `GET /api/realtime?topics=receipt-upload` | — | el canal SSE mientras se lee (ADR-017) |

## Eventos

No publica eventos de módulo. Por el canal en tiempo real manda `receipt-changed` (estado y pasos de
un ticket), `notice` (el aviso nuevo) y `purchases-changed`. Llama a `purchases.save(…)` dentro de su
transacción.

## El camino de un ticket (`rules.ts`)

1. **Cámara:** `POST /receipts` con el texto del QR. El servidor lo interpreta (`src/shared/fiscal-qr/`)
   y busca el repetido por CUIT y número (`purchases.findDuplicate`); si lo es, el ticket queda
   `duplicate` sin leer (R5.2). Las partes llegan una a una, pasan por `images.normalize` y van al
   almacén.
2. **Mail:** el adaptador del buzón entrega cada mail verificado (ADR-013); R3.3 decide los tickets
   (cada PDF, o cada imagen, o el texto); cada uno es un ticket `source: 'mail'`.
3. **Leer** (tarea en segundo plano, una a la vez por ticket, hasta 2 en paralelo):
   `receiptReader.read(…)`, con los pasos al canal. Cada ticket sigue solo (R2.2): la tarea no
   depende de la aplicación.
4. **Al terminar:** sin comercio, fecha o total, con marcas, con fecha dudosa, sin CUIT y sin comercio
   sin CUIT del mismo nombre, o con el QR corrigiendo algo → `to-review` (R4.1). Si es repetido →
   `duplicate` (R5.1). Si cierra → guardar solo (R2.3): en una transacción, `purchases.save` (que
   crea comercio, sucursal y productos), las copias (`images.copy`), el aviso `saved` y el fin de la
   lectura; después se borran las partes (R6.1). Si falla → `failed` con su motivo (02 · R5).
5. **Reemplazar:** el ticket nuevo se lee si hace falta y se guarda como siempre; la compra anterior se
   borra en la misma transacción en que la nueva queda guardada, conservando productos, nombres y
   uniones (R5.4). Si la lectura falla o se descarta, la anterior no se toca.
6. **Al arrancar el servidor:** los tickets que quedaron `reading` vuelven a leerse (la versión nueva
   no pierde un ticket, 00 · R1.5).

## Pantallas

- **1 · La cámara (`useCamera`, con `state.ts`):** estados `opening`, `aiming`, `taken` (una foto,
  R1.2), `parts` (R1.6), `sending`, `denied` (sin permiso de cámara). Acciones: `take()`,
  `retake(position?)`, `addPart()`, `removePart(position)`, `read()`, `cancel()`. Al sacar, busca el
  QR y achica (`packages/camera`). `read()` vuelve a Inicio enseguida (R2.1) y manda las partes en
  segundo plano; si se corta, el ticket queda `send-failed` con las fotos en memoria (R1.4).
- **2 · Los tickets en curso (`usePendingReceipts`):** la lista de Inicio, el más nuevo arriba, con
  los tres pasos (R2.9) y las acciones de cada estado: `retry`, `takeAnother`, `completeManually`,
  `discard` (con la confirmación de 00 · R3.6), `review`, `openDuplicate`. Abre y cierra el canal según
  ADR-017.
- **3 · Revisar (`useReview`, con `state.ts`):** la cuenta de arriba (Productos, Descuentos, Calculado,
  Total leído, diferencia), las etiquetas con el lugar al que llevan, los datos y renglones con lo
  marcado, las fotos con zoom. Cada cambio recalcula en el celular con `src/shared/receipt/` (se ve
  enseguida si cierra, R4.3) y se guarda en el borrador (`PUT /draft`). Acciones: `edit(field, value)`,
  `addLine()`, `removeLine(i)`, `addDiscount()`, `chooseStore(id)`, `newStore(name)`, `save()`,
  `discard()`, `goTo(flag)`. Sin conexión, se mira pero `save` está apagado (R4.7).
- **4 · Repetido (`useDuplicate`):** la compra guardada y el ticket nuevo lado a lado (comercio,
  sucursal, fecha, número, total); `replace()`, `discardNew()`, `openPrevious()`.
- **El aviso de guardado** (R2.3, R2.6): lo arma el marco con los avisos sin ver; «Ver» abre la
  compra.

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
  - **Fotos:** tope de 2 MB por parte y de 30 partes por ticket; el tipo se mira por sus primeros
    bytes; nunca las abre el servidor: van al contenedor `images` aislado (ADR-011). El texto del QR,
    hasta 512 caracteres, se vuelve a interpretar en el servidor.
  - **Mails:** solo los que pasan la verificación de ADR-013 (DKIM alineado con la dirección de
    Carlos); los demás se borran sin abrir sus adjuntos ni leerlos (R3.2). Tope de 25 MB por mail y de
    10 adjuntos; solo PDF, JPEG, PNG y WebP; el texto, como texto plano (el HTML se pasa a texto, sin
    cargar nada externo).
  - **El borrador:** se valida con el contrato y con los mismos topes que una compra.
- **Secretos:** `MAILBOX_PASSWORD` (la clave de aplicación del buzón), solo en el servidor.
