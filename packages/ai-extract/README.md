# @carlos-illobre/ai-extract

Mandar imágenes, un PDF o un texto a la IA de Anthropic con un esquema de salida, y recibir el JSON
que contesta y lo que costó:

- `createExtractor({ apiKey, model, prices, maxTokens, effort, maxRetries, fetch? })`: un modelo sin
  precio en la tabla no arranca. Sin clave, cada pedido falla como `no-key` sin salir a la red.
- `extract({ system, parts, schema, signal, onKey })`: un solo pedido con el flujo abierto y la
  salida estructurada (`output_config.format`), con el esfuerzo elegido y sin `thinking` ni
  `temperature`. Avisa cada clave de primer nivel del JSON la primera vez que aparece (`keys.ts`),
  para mostrar el avance. Devuelve `{ ok: true, json, costMicroUsd, model }` o `{ ok: false,
  failure, costMicroUsd }`. El JSON no se valida acá: lo valida quien lo pide, con su contrato.
- Las fallas (`failures.ts`): `no-credit` (402), `no-key` (401, 403 o sin clave), `unavailable`
  (408, 429, 5xx o la red, después de los reintentos del SDK), `timeout` (la señal), `refused` (el
  modelo se negó), `invalid-response` (cortada por el tope de tokens o que no es JSON) y
  `bad-request` (otro 4xx: un error del pedido).
- El costo (`cost.ts`): con el uso de la respuesta y una tabla de precios por modelo, en
  millonésimas de dólar por millón de tokens, con un segundo tramo si el modelo cobra distinto los
  pedidos largos. Si el modelo acepta respaldo (`fallbacks: true` en su precio), el pedido lleva
  `fallbacks: "default"` con la cabecera beta, y cada tramo de `usage.iterations` se cobra con el
  precio de su modelo; uno sin precio, con el más caro de la tabla. Si el pedido se corta, cuesta
  lo que ya se había usado.
- Las grabaciones (`recordings.ts`): `recordingFetch` graba cada respuesta (sin ningún encabezado
  del pedido: la clave nunca se graba), con la parte de texto del pedido (el cuerpo sin los archivos
  en base64), y `replayFetch` la repite según la huella de esa parte de texto: otra foto del mismo
  pedido usa la misma grabación; otro modelo, otra instrucción u otra cantidad de fotos, no. `testing.ts` arma respuestas a mano con el formato del flujo (eventos SSE).

- Probar una clave (`check.ts`): `checkKey({ apiKey, model, timeoutMs?, fetch? })` consulta el
  modelo (`GET /v1/models/{modelo}`), que no cobra, sin reintentos. Devuelve `{ ok: true }` o `{ ok:
  false, problem }`: `rejected-key` (401 o 403), `unknown-model` (404) o `unreachable` (lo demás). No
  dice si queda saldo.

La dirección de la API va fija (`https://api.anthropic.com`), para que una variable del entorno no
mande la clave a otro lado.

## De dónde sale

Es nuevo: Ferrebress no habla con una IA. Ferrebress puede usarlo para leer una lista de precios
fotografiada.
