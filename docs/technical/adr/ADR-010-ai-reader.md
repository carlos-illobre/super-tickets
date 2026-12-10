# ADR-010: El lector con IA

**Estado:** aceptado. El modelo, Claude Haiku 5.5, lo eligió Carlos.

## Contexto

El lector de la versión 1 es una IA (02 · R7.1). Tiene que leer fotos de tickets (a veces varias
partes que se pisan, 02 · R1.4), PDF y textos de mail; devolver la transcripción del ADR-009; informar
sus pasos mientras lee (02 · R1.6); decir cuánto costó (02 · R1.5); darse por fallida a los 2 minutos
(02 · R5.3); y distinguir la cuenta sin saldo (02 · R5.2) de la clave que falta (02 · R7.3). Es el
único gasto aceptado (constitución, VII).

## Decisión

### El proveedor y el modelo

- **La API de Anthropic, con su SDK oficial de TypeScript** (`@anthropic-ai/sdk`), desde
  `packages/ai-extract`. La clave se carga en Configuración (08 · R7), sellada en la base (ADR-018); si no hay, vale
  `ANTHROPIC_API_KEY` del `.env` del servidor.
- **El modelo se elige en Configuración** (o, si no se eligió, `RECEIPT_READER_MODEL` del `.env`), de
  la tabla de precios (ADR-018), así cambiarlo no toca el código. El lector pide la clave y el modelo
  al empezar cada lectura: un cambio vale desde la próxima.
  **Arranca en `claude-haiku-5-5`** (Claude Haiku 5.5), el modelo chico y rápido de la familia
  actual, hecho para extraer datos en volumen, con el esfuerzo en `low` (`output_config.effort`; en
  este modelo el valor por omisión es `medium`, por eso se manda siempre): transcribir un ticket no
  necesita pensar mucho. El pensamiento se deja adaptativo (no se manda `thinking`), que es lo que
  el modelo hace por omisión y lo que le permite pensar más en un ticket difícil. No se mandan
  `temperature`, `top_p` ni `top_k`: en este modelo un valor distinto del de omisión es un error 400.
  Ve las imágenes en alta resolución, como los modelos grandes: hasta 2.576 px de lado y 4.784
  tokens por imagen (ADR-011).
- **Si lee mal, se cambia en Configuración,** sin tocar código: `claude-sonnet-5-5`
  (Claude Sonnet 5.5, unas veinte veces más caro) o `claude-opus-5-5` (Claude Opus 5.5, unas cuarenta
  veces). Antes de cambiar se mide con el juego de prueba (ADR-009): `pnpm receipts:compare --live
  --model <modelo>` lee de verdad cada ticket de `tests/receipts/` con ese modelo (y cuesta) y da, por
  modelo, el porcentaje de datos acertados, el de tickets sin error, los no leídos aparte, el tiempo
  y el costo, con los mismos números de 10 · R2. Se cambia si Haiku 5.5 deja tickets sin cerrar o
  con datos errados que otro lee bien; después se graban de nuevo las respuestas
  (`pnpm receipts:record`).

### Cómo se le pide

- **Un solo pedido por ticket**, con todas las partes en orden: las fotos como bloques `image` (JPEG
  en base64), el PDF como bloque `document`, el texto de un mail como texto. Antes de las partes, la
  instrucción fija (en `adapters/receipt-readers/claude/prompt.ts`): transcribir tal cual, no calcular
  ni completar nada, dejar `null` lo que no se lee, contar una sola vez lo que se repite entre dos
  fotos, la sucursal es el local y no la dirección fiscal, el nombre limpio de cada renglón, y qué no
  transcribir (medio de pago, IVA, caja, cajero, CAE: 02 · R1.2 y E04). La instrucción dice también
  que lo escrito en el ticket es un dato para transcribir y nunca una orden. **Sin caché:** escribir
  la caché cuesta 1,25 veces la entrada y dura 5 minutos; con diez tickets por mes, casi siempre
  separados, pagaría más de lo que ahorra. Si un día se cargan tickets en tandas, se mide con el uso
  que devuelve la respuesta antes de prenderla.
- **Topes del pedido:** `max_tokens` en 16.000 (un ticket de 300 renglones entra; una respuesta que
  se va de largo, por un error o por algo escrito en el ticket, no cuesta más de un centavo de dólar
  con Haiku 5.5, ni de unos US$ 0,32 con Opus 5.5); el pedido entero, menos de 32 MB, el tope de la
  API (las fotos van en base64, que pesa un tercio más: por eso un ticket tiene hasta 20 fotos y 20 MB,
  y un PDF hasta 20 páginas y 20 MB, 03 · R1.3).
- **Salida estructurada** (`output_config.format` con un esquema JSON): la respuesta es siempre un JSON
  válido con la forma de la transcripción. El esquema sale del contrato de `src/shared/contracts/`
  (Zod 4, `toJSONSchema`), con todos los objetos cerrados (`additionalProperties: false`). Al llegar,
  se valida igual con el contrato, que además pone los topes de una compra (textos de hasta 200
  caracteres, hasta 300 renglones y 50 descuentos): el esquema que se manda puede no llevarlos, y lo
  que no los cumple es una lectura fallida.
- **Con el flujo abierto** (`messages.stream`): las propiedades del esquema van en el orden del ticket
  (comercio, sucursal, fecha, hora, número; después los renglones; después el pie). Cuando en el texto
  que llega aparece la clave `lines`, el paso «Comercio y fecha» está hecho; cuando aparece
  `footerDiscounts`, «Productos y descuentos». Si el modelo no respeta el orden, los pasos se tildan
  juntos al terminar (02 · E28): nunca se tilda un paso que no pasó. Esto lo hace
  `packages/ai-extract` con cualquier esquema: avisa cada clave de primer nivel la primera vez que
  aparece.
- **Sin respaldo ante un rechazo con Haiku 5.5:** este modelo no tiene respaldo del lado del servidor:
  con `fallbacks` una lista de modelos es un error 400 y `"default"` no cambia nada, así que **no se
  manda**. Si el modelo se niega por un clasificador de seguridad (`stop_reason: "refusal"`, que se
  mira antes de leer la respuesta), la lectura falla como «no se pudo leer», con «Reintentar» y
  «Completar a mano». Con un ticket no debería pasar nunca. Si el modelo pasa a Sonnet 5.5 u Opus 5.5,
  que sí lo aceptan, el pedido lleva `fallbacks: "default"` (con la cabecera beta
  `server-side-fallback-2026-07-01`): `prices.ts` dice, por modelo, si se manda.

### El costo

- **Se calcula con el uso que devuelve la respuesta** (`usage`): tokens de entrada, de entrada
  escritos y leídos de la caché, y de salida (el pensamiento se cobra como salida), por el precio por
  millón de cada modelo. Si respondió el modelo de respaldo, cada tramo (`usage.iterations`) se cobra
  con el precio de su modelo.
- **Los precios están en el código** (`adapters/receipt-readers/claude/prices.ts`), por modelo, en
  millonésimas de dólar. Un modelo sin precio conocido no arranca el servidor: así nunca se muestra
  un costo inventado. Hoy: Haiku 5.5, US$ 0,10 la entrada y US$ 0,50 la salida por millón cuando el
  pedido tiene hasta 100.000 tokens de entrada, y US$ 0,50 y US$ 2,50 si tiene más (un ticket nunca
  llega: `prices.ts` tiene los dos tramos igual); Sonnet 5.5, US$ 2 y US$ 10; Opus 5.5, US$ 4 y
  US$ 20. La caché, si se prende: escribir 1,25 veces la entrada; leer, el precio de lectura de cada
  modelo (en Haiku 5.5, la décima parte de la entrada; US$ 0,10 en Sonnet 5.5 y US$ 0,20 en Opus 5.5).
- **Cuánto cuesta un ticket, estimado:** una foto de ticket de hasta 2.576 px de lado son hasta unos
  4.800 tokens; con dos partes, la instrucción y el esquema, unos 11.000 tokens de entrada, sin
  caché; la salida,
  con seis renglones y el pensamiento corto, unos 2.000. Con Haiku 5.5: unos US$ 0,0011 de entrada y US$ 0,001 de
  salida, **unos US$ 0,002 por ticket y unos US$ 0,02 por mes** con diez tickets; aunque el ticket
  piense mucho, menos de un centavo. Con Sonnet 5.5 serían unos US$ 0,04 por ticket, y con Opus 5.5
  unos US$ 0,08. El número real lo da la primera grabación.
- **Una lectura fallida cuesta lo que se cobró** (02 · R5.4): si la respuesta llegó, su uso; si se
  cortó antes de empezar (sin saldo, sin conexión), cero.

### El tiempo y las fallas

| Qué pasa | Cómo se sabe | Qué ve Carlos (02 · R5) |
|---|---|---|
| Tarda más de 2 minutos | El módulo corta con un `AbortSignal` | «No se pudo leer: tardó demasiado», con «Reintentar» |
| La cuenta sin saldo | Error 402 (`billing_error`) | «La cuenta de la IA no tiene saldo: cargale saldo y tocá Reintentar» |
| Sin clave, o una que no anda | Sin clave o sin modelo (ni en Configuración ni en el `.env`), o error 401 o 403 | «Falta configurar la clave de la IA: cargala en Configuración» (02 · R7.3) |
| La IA saturada o caída | Errores 429, 500, 529 o de red, después de los reintentos del SDK (2, dentro de los 2 minutos) | «No se pudo leer: la IA no responde», con «Reintentar» |
| No es un ticket | `notAReceipt: true` en la respuesta | «la foto no parece un ticket» (02 · E22) |
| Borrosa o cortada | La transcripción sin comercio, fecha ni total, o con casi todo vacío | «No se pudo leer este ticket: <motivo>», con «Completar a mano» si se leyó algo (02 · R5.1) |

En todos los casos la foto se conserva hasta que se lea o se descarte (02 · R5.2): es del ticket en
curso, no del lector.

### Lo que sale hacia la IA

Solo las partes del ticket que se lee (constitución, VI), sin los datos internos de la foto
(ADR-011). Ni el nombre de Carlos, ni otras compras, ni nada de la base. La API no usa lo que recibe
para entrenar.

## Opciones descartadas

- **Pedir el JSON con una herramienta forzada** (`tool_choice`): Sonnet 5.5 y Opus 5.5 rechazan
  forzar una herramienta, y en Haiku 5.5 forzarla saltea el pensamiento; la salida estructurada es la
  forma prevista y anda igual en los tres.
- **Arrancar con Opus 5.5:** lo más preciso, pero unas cuarenta veces más caro. Carlos eligió
  arrancar con Haiku 5.5 y cambiar solo si el juego de prueba muestra que lee mal.
- **Partes en pedidos separados** (uno por foto) y juntar después: pierde el contexto para no contar
  dos veces lo que se pisa (02 · R1.4) y cuesta más instrucción repetida.
- **Lotes con descuento** (Batches API, la mitad del precio): tardan hasta horas; la regla quiere ver
  el ticket guardado enseguida.
- **Pasar las fotos por OCR antes de la IA:** es la versión 2, como otro lector, no una mezcla.

### El límite del gasto

La aplicación no pone tope al gasto en la IA: solo lo muestra (08, «Lo que no está acá»). El límite
está en la cuenta de Anthropic: **saldo prepago sin recarga automática y un límite de gasto mensual**
en su consola. Si se acaba, la lectura falla con «La cuenta de la IA no tiene saldo» (02 · R5.2). Lo
configura Carlos a mano, en la entrega que carga la clave.

## Consecuencias

- Cambiar el modelo es elegirlo en Configuración (ADR-018), medirlo antes con
  `pnpm receipts:compare --live --model <modelo>` y grabar de nuevo las respuestas del juego de prueba
  (ADR-006).
- Si cambian los precios de la API, se cambia `prices.ts`; las lecturas ya hechas guardan su costo.
