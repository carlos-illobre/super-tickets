# export (09 · Exportar)

La planilla de Excel con las compras y los ítems. Sin tablas. Decisión: ADR-016.

## API (`/api/export/…`)

| Ruta | Sale |
|---|---|
| `GET /summary` | `{ purchaseCount, itemCount }` (R1.5, R1.6) |
| `GET /spreadsheet.xlsx` | el archivo, `Content-Disposition: attachment; filename="super-tickets-<hoy>.xlsx"` (R1.1). `409 empty` sin compras |

## Eventos

Ninguno.

## Armar la planilla (`rules.ts`)

Lee todo por `purchases.allForExport()` (el detalle de cada compra, con comercio, sucursal y producto
en lote, y el CUIT) y arma dos hojas para `packages/spreadsheet`; cuántas compras e ítems, por
`purchases.exportCounts()`:

- **«Compras»** (R1.2), de la más vieja a la más nueva: fecha, hora, comercio, CUIT, sucursal, número,
  total, ahorro, «no cierra por» (vacío si cierra, con la tolerancia vigente).
- **«Ítems»** (R1.3): fecha, comercio, sucursal, número, producto, descripción, código, cantidad,
  unidad («kg» o «un.»), precio unitario, importe, descuentos (suma), detalle (cada descuento con su
  nombre como lo imprime el ticket y su importe: «15% Billeteras Virtuales −1.973,81; …») y lo
  pagado. Un ítem sin descuentos deja vacías esas dos columnas.
- El CUIT con sus guiones y el número de comprobante, como texto (para no perder los ceros de
  adelante).
- Importes y cantidades como números (pesos con dos decimales, cantidades con tres) y fechas como
  fechas (R1.4).

## Pantallas

- **1 · Exportar (`useExport`):** qué trae cada hoja y «148 compras · 1.206 ítems»; `download()` trae
  la planilla con `api.file` (la sesión va en la cookie), mientras tanto dice «Armando la
  planilla…», y la guarda con `platform/files.ts` (un enlace de descarga a los bytes ya bajados) como
  «super-tickets-<hoy>.xlsx»; bajada, dice su nombre (maqueta 3). Si no se pudo, lo avisa y vuelve a
  contar. Apagado sin compras o sin conexión (R1.5).

## Cuentas

Lo pagado y el ahorro de `src/shared/receipt/`; el cierre de `src/shared/receipt/checks.ts`.

## Seguridad

- **Datos:** todas las compras; el archivo sale entero.
- **Quién:** solo con sesión; la descarga es `GET` con la cookie `SameSite=Strict`, así otro sitio no
  la puede disparar con la sesión.
- **Entrada de afuera:** ninguna. **Fórmulas:** los textos que vienen de tickets (descripciones,
  nombres) se escriben como texto, nunca como fórmula: un texto que empieza con `=`, `+`, `-` o `@`
  va como celda de texto, contra la inyección de fórmulas (`packages/spreadsheet` no escribe
  fórmulas).
- **La respuesta:** `Cache-Control: no-store` y `X-Content-Type-Options: nosniff`.
- **Secretos:** ninguno.
