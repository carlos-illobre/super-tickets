# 10 · Comparar lectores: reglas

Versión 2. Leer los mismos tickets con la IA y con el OCR y comparar cuánto aciertan, cuánto tardan y
cuánto cuestan (constitución, IV), para decidir qué lector conviene. El lector con OCR cumple todo
lo del capítulo 02, igual que la IA.

**Lo que no está acá, y por qué:**

- **Las fotos del juego de prueba no viven en la aplicación,** que no guarda fotos originales
  (constitución, V): se guardan aparte, con el sistema (constitución, VIII).
- **No se elige el lector solo según la comparación:** la comparación informa; el lector lo elige
  Carlos (08 · R1).

## 1. El juego de tickets de prueba

- **R1.1** **Es un conjunto de tickets de verdad,** cada uno con sus fotos (o su mail) y lo que
  debería leerse de él: los mismos datos que devuelve un lector (02 · R1.2).
- **R1.2** **Crece con los tickets que Carlos manda aparte;** lo que debería leerse se arma con la
  compra ya guardada y revisada en la aplicación. Conviene uno o dos de cada comercio donde compra y
  algunos difíciles (arrugado, con poca luz, en varias fotos, de un mail).

## 2. Qué se compara

- **R2.1** **Los aciertos,** dato por dato contra lo que debería leerse: del ticket, el CUIT, la
  fecha, la hora, el número de comprobante y el total; de cada renglón, el código, la cantidad, el
  precio unitario, el importe y los descuentos. Se dan dos números: el porcentaje de datos acertados y
  el de tickets sin ningún error.
- **R2.2** **El tiempo:** el promedio y el máximo por ticket.
- **R2.3** **El costo:** el promedio por ticket y el total, en dólares.
- **R2.4** **Un dato que el lector dejó vacío y marcado** (02 · R1.3) cuenta como no acertado, pero se
  cuenta aparte de los errores: equivocarse es peor que avisar que no pudo.

## 3. Comparar con el juego de prueba

- **R3.1** **Se hace a pedido de Carlos,** fuera del uso diario: se leen todos los tickets del juego
  con los dos lectores.
- **R3.2** **El resultado** se ve en Comparar lectores: la fecha de la comparación, cuántos tickets, y
  por lector los números de R2; debajo, cada ticket con los errores de cada lector.

## 4. Comparar en el uso diario

- **R4.1** **Al cargar un ticket se puede pedir «Leer con los dos»** (en la cámara, solo en la versión
  2). El lector elegido decide la compra como siempre; el otro lee solo para comparar, y su costo se
  suma al gasto de lecturas (08 · R3).
- **R4.2** **Lo que debería leerse es la compra tal como quedó guardada** (con sus correcciones, si
  las hubo). Si se guardó sola, sin revisar, lo leído por el lector elegido cuenta como verdad, así que
  esta comparación favorece al elegido: por eso vale más la del juego de prueba.
- **R4.3** **El resultado** se suma en Comparar lectores, aparte del juego de prueba, con los mismos
  números de R2. Si la compra se corrige después, la comparación de ese ticket se vuelve a calcular;
  si se borra, ese ticket sale de la comparación, porque ya no hay contra qué comparar.

## Escenarios

- **E01** **Dado** el juego de prueba con el ticket de Diarco, **cuando** se compara, **entonces** cada
  lector muestra su porcentaje de datos acertados, de tickets sin error, su tiempo y su costo.
- **E02** **Dado** que el OCR leyó el total de Diarco como $ 77.032,15, **cuando** se compara,
  **entonces** cuenta como error del OCR en el total.
- **E03** **Dado** que la IA dejó vacío y marcado un precio, **cuando** se compara, **entonces** cuenta
  como no acertado, aparte de los errores.
- **E04** **Dado** la versión 2 y «Leer con los dos», **cuando** se carga un ticket, **entonces** la
  compra la decide el lector elegido y la lectura del otro se suma a la comparación diaria y al gasto
  de lecturas.
- **E05** **Dado** un ticket leído con los dos y guardado solo, **cuando** Carlos corrige un importe de
  la compra, **entonces** la comparación de ese ticket se vuelve a calcular contra la compra
  corregida.
- **E06** **Dado** la versión 1, **cuando** Carlos abre la cámara, **entonces** no aparece «Leer con
  los dos».
- **E07** **Dado** un ticket leído con los dos y guardado, **cuando** Carlos borra la compra,
  **entonces** ese ticket ya no cuenta en la comparación del uso diario; el costo de sus lecturas
  sigue en el gasto de lecturas (08 · R3).
