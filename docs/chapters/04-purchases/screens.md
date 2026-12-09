# 04 · Compras: pantallas

Qué muestra cada pantalla y qué se puede hacer en ella, por su funcionalidad; el aspecto lo fija la
maqueta aprobada, la [maqueta 3](../../design/mockups/v3/index.html). Las reglas están en [rules.md](rules.md). Valen las generales de
[00 · pantallas](../00-app/screens.md).

## 1. Compras

**Muestra:**

- El mes, con cuántas compras y su total (R2.2), y «anterior» y «siguiente» (R2.3).
- Las compras del mes, la más nueva arriba, cada una con la cadena impresa en su ticket y su logo o su inicial (05 · R1.6, R1.7), su sucursal, la fecha, el total
  y la marca «no cierra por $ X» si la tiene (R2.1).

**Se puede:** cambiar de mes; tocar una compra para ver su detalle (pantalla 2).

**Vacía:** sin ninguna compra, «Todavía no cargaste ningún ticket», con «Cargar ticket». Un mes sin
compras: «No hay compras en <mes>».

## 2. El detalle de una compra

**Muestra:**

- La cadena impresa en el ticket, con su logo o su inicial (05 · R1.6, R1.7), la sucursal, la fecha y la hora, y el número de
  comprobante.
- Los ítems: el nombre del producto y, debajo, la descripción del ticket; la cantidad o el peso, el
  precio unitario, el importe, cada descuento con su nombre y lo pagado (R3.1). Los renglones
  marcados, resaltados.
- Los descuentos sobre la compra entera.
- El total, el ahorro y, si la tiene, la marca «no cierra por $ X».
- «Ver ticket» (R3.2).

**Se puede:**

- Tocar un dato para corregirlo (R4.1); se guarda al cambiarlo, con «Deshacer». La marca «no cierra»
  se actualiza sola (R4.2).
- Agregar y quitar ítems y descuentos.
- Tocar el nombre de un producto para ir a su ficha (R3.3; 06 · pantalla 2).
- «Ver ticket»: las copias a pantalla completa, una debajo de la otra, con zoom.
- «Borrar compra», con confirmación (R5.1); vuelve a la lista.
