# reader-comparison (10 · Comparar lectores, versión 2)

Comparar la IA y el OCR con el juego de prueba y en el uso diario. Se construye en la versión 2; este
diseño fija dónde entra para que la versión 1 no lo impida.

## Tablas (esquema `reader_comparison`)

| Tabla | Columnas |
|---|---|
| `runs` | `id`, `kind` (`test-set` \| `daily`), `started_at`, `finished_at`, `ticket_count` |
| `results` | `run_id`, `ticket` (la carpeta del juego de prueba o el `purchase_id`), `reader`, `fields_total`, `fields_right`, `fields_unread`, `is_perfect`, `duration_ms`, `cost_usd_micros`, `errors` (`jsonb`: cada dato errado con lo esperado y lo leído) |

En el uso diario hay una sola corrida `daily` que se va sumando.

## La fachada y el uso diario

- «Leer con los dos» (R4.1): `receipt-upload` llama a `receiptReader.read` con el elegido y, aparte,
  con el otro (`for_comparison`); el segundo no decide nada y su costo cuenta en las lecturas.
- Escucha `purchase-saved` y `purchase-changed` para comparar lo que leyó cada lector contra la
  compra como quedó (R4.2, R4.3) y `purchase-deleted` para sacarla (R4.3).

## El juego de prueba

Las fotos no viven en la aplicación (R1; constitución, V): `pnpm receipts:compare --live --readers
ai,ocr` corre en la VM, dentro del contenedor del servidor (`docker compose run`), con
`tests/receipts/` montado de solo lectura y las claves que ya tiene ese contenedor, y guarda la
corrida por la fachada del módulo. No hay una ruta para subir corridas ni una llave aparte: una
llave impresa en los registros sería un secreto en los registros, y una ruta más es una puerta más. Lo esperado sale de `expected.json` (ADR-009), armado con la compra ya revisada (R1.2).

## API (`/api/reader-comparison/…`)

| Ruta | Sale |
|---|---|
| `GET /` | la última corrida del juego y la diaria: por lector, % de datos acertados, % de tickets sin error, no leídos aparte, tiempo promedio y máximo, costo promedio y total (R2, R3.2) |
| `GET /runs/:id/tickets` | cada ticket con los errores de cada lector |

## Cuentas (`src/server/modules/reader-comparison/compare.ts`)

`compare(expected, read)`: dato por dato (CUIT, fecha, hora, número, total; por renglón, código,
cantidad, precio unitario, importe y descuentos), con los renglones emparejados por orden y código;
un dato vacío y marcado cuenta como no acertado y aparte (R2.4).

## Pantallas

- **1 · Comparar lectores (`useReaderComparison`):** los números de los dos lectores lado a lado, la
  fecha y cantidad de tickets, y debajo cada ticket con sus errores. Solo en Más en la versión 2.

## Seguridad

- **Datos:** lo leído y lo esperado de cada ticket (sin fotos).
- **Quién:** solo con sesión, y solo para mirar; las corridas las escribe el comando de la VM.
- **Entrada de afuera:** `expected.json` de cada ticket se valida con su contrato y topes (hasta 500
  tickets).
- **Secretos:** las claves de los lectores siguen solo en el servidor.
