# 02 · Lector de tickets: resumen

Lo que vale para cualquier lector: qué recibe, qué devuelve, cómo se controla lo leído y cuánto
cuesta cada lectura. En la versión 1 lee una IA; en la versión 2, también un OCR (capítulo 10).

**Estado:** preguntas en curso.

## Lo confirmado

- **Recibe el ticket en una o varias fotos,** en orden, las que hagan falta, o como llega por mail
  (capítulo 03), y devuelve la compra leída; lo que no pudo leer queda vacío y marcado, nunca supuesto
  (constitución, IV).
- **Qué se guarda de cada ticket:** el comercio y la sucursal, la fecha y la hora, el número de
  comprobante, el total y la cantidad de unidades; de cada ítem, la descripción, el código, la
  cantidad o el peso, el precio unitario, el importe y cada descuento con su nombre; y los descuentos
  sobre la compra entera. Lo que no es de lo que Carlos pidió (la hora, el número de comprobante, el
  total, los descuentos y la cantidad de unidades) se guarda porque hace falta para los controles y
  para reconocer un ticket repetido.
- **Qué no se guarda:** el IVA, la caja, el cajero, el número de transacción, el CAE, el número de
  pago ni la dirección fiscal. El CUIT se usa al leer para reconocer el comercio y queda solo en el
  comercio (capítulo 05).
- **Propone un nombre limpio** para cada producto nuevo (marca, tipo y contenido); la descripción
  del ticket se guarda igual en el ítem.
- **Se controla solo:**
  - cada renglón cumple cantidad × precio unitario = importe;
  - la cantidad de unidades coincide con la del ticket;
  - los ítems menos los descuentos dan el total, con hasta **$ 100** de diferencia.
  Lo que no cumple queda marcado en su renglón, y el ticket pasa por revisión (capítulo 03).
- **El QR fiscal del ticket se usa cuando se lee:** confirma la fecha, el número de comprobante y el
  total, y reconoce el comercio, sin mandar nada afuera.
- **Una foto que no se puede leer:** se avisa y se ofrecen las dos salidas, sacar otra o completar a
  mano lo que falta.
- **Cada lectura guarda su tiempo y su costo** (capítulo 08).

## Lo que falta decidir

- No guardar el medio de pago (propuesta, [tanda 2](../questions-round-2.md), P3).
- Si los $ 100 de tolerancia son fijos o un ajuste que Carlos puede cambiar ([tanda 2](../questions-round-2.md), P4).
- Si el QR manda cuando no coincide con lo leído ([tanda 2](../questions-round-2.md), P5).
- Qué pasa si la lectura falla por la IA o la conexión ([tanda 2](../questions-round-2.md), P6).
- Si se lee el contenido del envase y el precio por kilo o litro ([tanda 2](../questions-round-2.md), P17).
