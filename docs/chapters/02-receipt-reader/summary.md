# 02 · Lector de tickets: resumen

Lo que vale para cualquier lector: qué recibe, qué devuelve, cómo se controla lo leído y qué pasa
cuando falla. En la versión 1 lee una IA; en la versión 2, también un OCR (capítulo 10).
[Reglas](rules.md) · [pantallas](screens.md) (no tiene propias).

**Estado:** reglas y pantallas escritas; falta que Carlos confirme lo propuesto.

## Lo confirmado

- **Informa sus pasos mientras lee,** si puede, sin porcentaje (R1.6).
- **Recibe el ticket** en las fotos que hagan falta, o como llegó por mail, y devuelve la compra
  leída; lo que no pudo leer queda vacío y marcado (R1).
- **Qué se guarda:** comercio y sucursal, fecha y hora, número de comprobante, total, cantidad de
  unidades; de cada renglón, descripción, código, cantidad o peso, precio unitario, importe y cada
  descuento con su nombre; los descuentos sobre la compra entera. No se guardan el medio de pago, el
  IVA, la caja, el cajero, el CAE ni el número de pago (R1.2).
- **El QR manda:** si no coincide con lo leído, vale el QR y el ticket pasa por revisión (R2).
- **Los controles:** cada renglón (cantidad × precio = importe), la cantidad de unidades y el cierre
  con una tolerancia que arranca en $ 100 y Carlos puede cambiar (R3).
- **Dos renglones se juntan** solo con el mismo código, la misma descripción y el mismo precio (R4.1).
- **Devoluciones y anulaciones restan** del producto; bolsas y recargos son ítems comunes (R4.2,
  R4.3).
- **Si la lectura falla:** «Sacar otra» y «Completar a mano»; si falla la IA o la conexión,
  «Reintentar», con la foto conservada (R5).
- **Un nombre limpio** propuesto para cada producto nuevo (R6).
- **No se lee el contenido del envase;** el precio por kilo queda solo para los productos por peso.

## Propuesto, a confirmar

- Una fecha posterior a hoy, o de más de un año atrás, queda marcada y el ticket pasa por revisión
  (R3.8).
- El código es de barras si tiene 8, 12 o 13 dígitos con su dígito verificador correcto; si no, es
  interno (R4.5).
- Los descuentos del pie son el resumen de los de los renglones; uno que no figura en ningún renglón
  es sobre la compra entera (R3.4).
- El cierre se calcula con los renglones, no con el subtotal impreso, que trae el redondeo (R3.3).
- Un CUIT que no cumple su dígito verificador se toma como no leído (R3.6).
- Una lectura que tarda más de 2 minutos se da por fallida (R5.3).
- No se guarda la marca de oferta «*».

## Lo que falta decidir

Nada.
