# 09 · Exportar: reglas

Llevarse los datos en una planilla, para mirarlos o hacer cuentas por fuera de la aplicación
(constitución, VI).

**Lo que no está acá, y por qué:**

- **No van las copias del ticket:** la planilla es para hacer cuentas, y las imágenes la harían
  pesada (03 · R6.4).
- **No hay archivo para restaurar ni copias que se manden solas:** las copias de seguridad para no
  perder datos las resuelve el diseño técnico.
- **No se importa nada:** la cuenta empieza cuando la aplicación está en uso.

## 1. La planilla

- **R1.1** **«Bajar planilla»** baja un archivo de Excel con todas las compras, que se abre en Excel y
  en Google Sheets. Se llama «supermercado-<fecha de hoy>.xlsx»: «supermercado-2026-12-08.xlsx».
- **R1.2** **La hoja «Compras»,** un renglón por compra, de la más vieja a la más nueva: fecha, hora,
  comercio, CUIT, sucursal, número de comprobante, total, ahorro y «no cierra por» (vacío si cierra).
- **R1.3** **La hoja «Ítems»,** un renglón por ítem, en el orden de sus compras: fecha, comercio,
  sucursal, número de comprobante, producto (su nombre), descripción del ticket, código, cantidad,
  unidad, precio unitario, importe, descuentos (la suma), detalle de los descuentos (sus nombres e
  importes) y lo pagado (04 · R1.2).
- **R1.4** **Los importes y las cantidades van como números,** y las fechas como fechas, para poder
  sumarlos y ordenarlos en la planilla.
- **R1.5** **Sin compras,** «Bajar planilla» está apagado y dice «Todavía no hay compras para
  exportar». Sin conexión, también apagado (00 · R3.2).

- **R1.6** **Antes de bajarla, la pantalla dice qué trae cada hoja** («Compras: una fila por compra»,
  «Ítems: una fila por ítem») **y cuánto se va a bajar:** «148 compras · 1.206 ítems».

## Escenarios

- **E01** **Dado** el ticket de Diarco guardado, **cuando** Carlos baja la planilla, **entonces** la
  hoja «Compras» tiene un renglón con Diarco Barrio, 06/12/2026, 18:54, total 77082,15 y ahorro
  12014,86, y la hoja «Ítems» tiene 5 renglones.
- **E02** **Dado** la planilla abierta en Excel, **cuando** Carlos suma la columna del total,
  **entonces** suma como números.
- **E03** **Dado** el bife, **cuando** se mira en «Ítems», **entonces** dice cantidad 2,06, unidad kg,
  precio unitario 25499, importe 52527,95, descuentos 7879,2 y «15 % En Cortes de Carne Vacuna
  Seleccionada».
- **E04** **Dado** que no hay compras, **cuando** Carlos abre Exportar, **entonces** «Bajar planilla»
  está apagado y dice «Todavía no hay compras para exportar».
- **E05** **Dado** el 8 de diciembre de 2026, **cuando** Carlos baja la planilla, **entonces** el
  archivo se llama «supermercado-2026-12-08.xlsx».
- **E06** **Dado** una compra guardada que no cierra por $ 300,00, **cuando** Carlos baja la planilla,
  **entonces** su renglón en «Compras» dice 300 en «no cierra por»; en las que cierran, está vacío.
- **E07** **Dado** 148 compras con 1.206 ítems, **cuando** Carlos abre Exportar, **entonces** ve qué trae
  cada hoja y «148 compras · 1.206 ítems» antes de «Bajar planilla».
