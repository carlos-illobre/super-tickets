# Tickets de prueba

Fotos de tickets de verdad, con lo que debería leerse de cada una (constitución, principio VIII).
Sirven para probar el lector de tickets y para comparar lectores. Se guardan sin los datos internos de
la foto (modelo del celular, ubicación) y derechas. Cada ticket tiene su carpeta; el formato de lo
esperado lo fija el diseño técnico.

## diarco-barrio-2026-12-06

Diarco Barrio, sucursal 383 (San Martín 546), 06/12/2026 18:54:54, Factura B 02809-00202637.
CUIT 30-60737179-9 (Autoservicio Mayorista Diarco S.A.); el local está en Av. San Martín 546 y la
dirección fiscal, que no se guarda, es Maipú 510.
`full.jpg` es el ticket entero; `top.jpg` y `bottom.jpg`, sus dos mitades (se pisan en la leche).

| Descripción | Código | Cantidad | Precio unitario | IVA | Importe | Descuento |
|---|---|---|---|---|---|---|
| Cacao Nesquik 800 Gr | 8445291121904 | 1 | 13.158,75 | 21 % | 13.158,75 | 1.973,81 (15 % Billeteras Virtuales) |
| Bife De Chorizo En Trozo x Kg | 17637 | 1,095 kg | 25.499,00 | 10,5 % | 27.921,41 | 4.188,22 (15 % En Cortes de Carne Vacuna Seleccionada) |
| Bife De Chorizo En Trozo x Kg | 17637 | 0,965 kg | 25.499,00 | 10,5 % | 24.606,54 | 3.690,98 (15 % En Cortes de Carne Vacuna Seleccionada) |
| Gaseosa Coca Cola 2.25 Lt (en oferta) | 7790895000997 | 2 | 4.499,00 | 21 % | 8.998,00 | — |
| Leche LS Ultra Entera Fortificada c/ vitaminas 3 Sachet 1L | 7790742348302 | 3 | 2.597,87 | 21 % | 7.793,61 | 1.169,04 (15 % Billeteras Virtuales) |
| Papel Higienico Okey Max 6x80 mts LP | 7798182430182 | 1 | 6.618,70 | 21 % | 6.618,70 | 992,81 (15 % Billeteras Virtuales) |

- **Subtotal sin descuentos:** 89.097,00 (los renglones suman 89.097,01: redondeo del comercio).
- **Descuentos:** 15 % Billeteras Virtuales 4.135,66; 15 % En Cortes de Carne Vacuna Selecc 7.879,20.
  **Ahorro total:** 12.014,86.
- **Total:** 77.082,15 (subtotal menos descuentos da 77.082,14). **Pagado con:** Mercado Pago.
- **IVA contenido:** 9.871,58. **Cantidad de unidades:** 9.

`expected.json` lo arma a mano quien mira las fotos: las cuentas cierran (los renglones menos sus
descuentos dan el total; el bloque «Descuentos» del pie resume los de los renglones). El QR está
cortado en las tres fotos, así que `qr` es `null`. Lo de `after` (5 ítems, cierra, sin marcas) es
lo que queda después de los controles (02 · R3), con la tolerancia con que arranca la aplicación;
`pnpm receipts:compare` lo compara también.

`recorded/claude-haiku-5-5/` tiene las respuestas de la IA para `full` y `top+bottom`. **Las de
ahora están armadas a mano** (`"handMade": true`): la transcripción leída de las fotos, con el formato
exacto del flujo de la API y tokens estimados. Se reemplazan con `pnpm receipts:record
diarco-barrio-2026-12-06`, que llama de verdad (ver docs/operations/deploy.md).
