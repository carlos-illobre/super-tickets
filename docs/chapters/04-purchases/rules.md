# 04 · Compras: reglas

Las compras guardadas: qué tiene cada una, cómo se listan, cómo se corrigen y cómo se borran. Todas
son de Carlos y todas cuentan en los gastos (07).

**Lo que no está acá, y por qué:**

- **No se cargan compras a mano** sin ticket: Carlos solo lleva las compras con ticket.
- **No se traen compras anteriores:** la cuenta empieza cuando la aplicación está en uso.
- **No se guarda el medio de pago:** no hay análisis que lo use, y el descuento ya dice de dónde sale
  («15 % Billeteras Virtuales»).
- **No hay buscador de compras:** con unos 10 tickets por mes se encuentran a ojo; se agrega si hace
  falta.

## 1. La compra

- **R1.1** **Una compra tiene:** su comercio y su sucursal (05), la fecha y la hora, el número de
  comprobante, sus ítems, los descuentos sobre la compra entera, el total impreso, la cantidad de
  unidades del ticket y las copias chicas del ticket (03 · R6).
- **R1.2** **Un ítem tiene:** su producto (06), la descripción del ticket, el código, la cantidad o el
  peso, el precio unitario, el importe, sus descuentos (cada uno con su nombre y su importe) y **lo
  pagado**: el importe menos sus descuentos, menos su parte de los descuentos sobre la compra entera,
  repartidos en proporción al importe de cada ítem.
- **R1.3** **El ahorro de una compra** es la suma de todos sus descuentos. **El gasto de una compra**
  es su total impreso (07 · R1.1).
- **R1.4** **Una compra que no cierra** (02 · R3.3) lleva la marca «no cierra por $ X». La marca se
  calcula siempre con la tolerancia vigente (08 · R2.2) y se vuelve a calcular al corregirla (R4.2).

## 2. La lista

- **R2.1** **Las compras se ven por mes,** la más nueva arriba (por fecha y hora). Cada una muestra el
  comercio, la sucursal, la fecha, el total y, si la tiene, la marca «no cierra por $ X».
- **R2.2** **Arriba, el mes:** «Diciembre 2026 · 8 compras · $ 412.300,00»; el total es el gasto del
  mes (07 · R1.1).
- **R2.3** **Se pasa al mes anterior o al siguiente;** se arranca en el mes en curso. Desde Gastos se
  llega al mes que se tocó (07 · R1.4). No se puede pasar a un mes posterior al en curso.

## 3. El detalle

- **R3.1** **Muestra todo lo de R1.1 y R1.2:** el comercio y la sucursal, la fecha y la hora, el número
  de comprobante, cada ítem con su nombre de producto (y la descripción del ticket debajo), su
  cantidad, su precio unitario, su importe, sus descuentos y lo pagado; los descuentos sobre la compra
  entera; el total, el ahorro y la marca «no cierra», si la tiene.
- **R3.2** **«Ver ticket»** abre las copias chicas a pantalla completa, una debajo de la otra, con
  zoom (03 · R6.2).
- **R3.3** **Tocar el nombre del producto de un ítem** lleva a su producto, con la evolución de su precio (06 · R5).

## 4. Corregir

- **R4.1** **Se puede corregir todo:** el comercio, la sucursal, la fecha, la hora, el número de
  comprobante, el total y cada ítem (descripción, código, cantidad o peso, precio unitario, importe y
  descuentos); agregar y quitar ítems y descuentos. Se guarda al cambiarlo, con «Deshacer»
  (00 · R3.5).
- **R4.2** **Al corregir se vuelven a hacer los controles** del renglón y del cierre (02 · R3.1,
  R3.3): la marca «no cierra» y las de los renglones se ponen o se sacan solas. En un ítem hecho de
  varios renglones juntados (02 · R4.1), cantidad × precio unitario = importe tolera un centavo por
  cada renglón juntado: el bife, de dos renglones, hasta dos centavos.
- **R4.3** **Cambiar el código o la descripción de un ítem** lo vuelve a unir con su producto según
  06 · R1: con uno que ya existe o con uno nuevo. **Cambiar el comercio de la compra** vuelve a unir
  todos sus ítems sin código de barras, que son productos de un comercio (06 · R1.2, R1.3), y pasa la
  compra a la sucursal de ese comercio que coincida, o la crea (05 · R2.2).
- **R4.4** **Cambiar la fecha** pasa la compra a su mes, y los gastos, la evolución del precio y la
  inflación personal de los meses que toca se recalculan.
- **R4.5** **Sin conexión** no se corrige (00 · R3.2).
- **R4.6** **Todo lo que sale de la compra se recalcula al corregirla:** lo pagado y el ahorro, el
  gasto del mes (07 · R1.1), el precio del mes de sus productos (06 · R5.2) y la inflación personal
  (07 · R2). Un producto o un comercio que se queda sin compras por la corrección deja de existir
  (06 · R1.7; 05 · R1.5). «Deshacer» deja todo como estaba.
- **R4.7** **El comercio, la fecha y el total no se pueden dejar vacíos** (03 · R4.4): se dice qué
  falta y el dato vuelve a ser el de antes.

## 5. Borrar

- **R5.1** **«Borrar compra»** pide confirmación, porque no se recupera: «¿Borrar la compra de Diarco
  Barrio del 06/12 por $ 77.082,15? No se puede recuperar».
- **R5.2** **Se borra con sus copias del ticket,** y los gastos, la inflación personal y los productos
  se recalculan. Un producto que se queda sin compras deja de existir (06 · R1.7).

## Escenarios

### La compra y la lista

- **E01** **Dado** el ticket de Diarco guardado, **cuando** se abre Compras en diciembre de 2026,
  **entonces** aparece «Diarco Barrio · 383 · Av. San Martín 546 · 06/12 · $ 77.082,15», sin marca.
- **E02** **Dado** el ticket de Diarco, **cuando** se abre su detalle, **entonces** muestra 5 ítems,
  el bife en uno solo de 2,060 kg, el ahorro $ 12.014,86 y el total $ 77.082,15.
- **E03** **Dado** el cacao ($ 13.158,75 con $ 1.973,81 de descuento) y sin descuentos sobre la compra
  entera, **cuando** se mira, **entonces** lo pagado es $ 11.184,94.
- **E04** **Dado** una compra con dos ítems de $ 6.000 y $ 4.000 y un cupón de $ 1.000 sobre la compra
  entera, **cuando** se mira, **entonces** lo pagado es $ 5.400,00 y $ 3.600,00.
- **E05** **Dado** compras en noviembre y diciembre, **cuando** se abre Compras, **entonces** se ven
  las de diciembre, la más nueva arriba, y «anterior» lleva a noviembre.
- **E06** **Dado** el mes en curso, **cuando** se mira, **entonces** no hay «siguiente».
- **E07** **Dado** un mes sin compras, **cuando** se mira, **entonces** dice «No hay compras en
  noviembre 2026».

### Corregir

- **E08** **Dado** una compra guardada, **cuando** Carlos cambia la cantidad de la leche de 3 a 2,
  **entonces** se guarda, aparece «Deshacer», y el renglón queda marcado porque 2 × $ 2.597,87 no da
  $ 7.793,61.
- **E09** **Dado** una compra marcada «no cierra por $ 300», **cuando** Carlos corrige el importe que
  estaba mal y cierra, **entonces** la marca desaparece.
- **E10** **Dado** un ítem con el código 7790895000997 mal leído como 7790895000991, **cuando** Carlos
  corrige el código, **entonces** el ítem pasa al producto de la Coca Cola.
- **E11** **Dado** una compra del 08/12 que era del 06/11, **cuando** Carlos corrige la fecha,
  **entonces** la compra pasa a noviembre y los gastos de los dos meses se recalculan.
- **E12** **Dado** una compra sin conexión, **cuando** Carlos intenta corregirla, **entonces** no
  puede (00 · R3.2).

### Borrar

- **E13** **Dado** una compra, **cuando** Carlos toca «Borrar compra» y confirma, **entonces** se borra
  con sus copias y el gasto del mes baja en su total.
- **E14** **Dado** el aviso para borrar, **cuando** Carlos cancela, **entonces** no cambia nada.
- **E15** **Dado** un producto comprado una sola vez, **cuando** se borra esa compra, **entonces** el
  producto ya no aparece en Productos.

### Lo que cruza capítulos

- **E16** **Dado** la leche de la compra de Diarco, mal leída a $ 2.597,87 cuando costaba $ 2.497,87,
  **cuando** Carlos corrige el precio unitario y el importe, **entonces** cambian el precio de
  diciembre de la leche en su evolución (06 · R5) y la inflación personal de diciembre (07 · R2).
- **E17** **Dado** una compra guardada, **cuando** Carlos borra la fecha y no escribe otra,
  **entonces** dice «Falta la fecha» y la compra sigue con la fecha que tenía.
- **E18** **Dado** la compra de Diarco guardada por error en otro comercio, **cuando** Carlos le
  corrige el comercio a Diarco, **entonces** el bife (código interno 17637) pasa al producto de Diarco
  con ese código, o crea uno, y la leche y los demás ítems con código de barras siguen en su producto.
- **E19** **Dado** una compra con un ítem que es la única compra de su producto, **cuando** Carlos
  quita ese ítem, **entonces** el producto ya no aparece en Productos; con «Deshacer», vuelve.
- **E20** **Dado** el bife, juntado de dos renglones (2,060 kg × $ 25.499,00 = $ 52.527,94, con
  $ 52.527,95 de importe), **cuando** Carlos corrige otro dato de la compra, **entonces** el bife no
  queda marcado: la diferencia de un centavo está dentro de los dos que tolera.
