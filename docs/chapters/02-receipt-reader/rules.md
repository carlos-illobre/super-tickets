# 02 · Lector de tickets: reglas

Lo que vale para cualquier lector de tickets: qué recibe, qué devuelve, qué controles se le hacen a
lo leído y qué pasa cuando no se puede leer. En la versión 1 lee una IA; en la versión 2, también un
OCR, y se comparan (capítulo 10). Cambiar de lector no cambia nada más de la aplicación
(constitución, IV).

Los ejemplos usan el ticket de Diarco Barrio del 06/12/2026: seis renglones, subtotal $ 89.097,00,
descuentos $ 12.014,86, total $ 77.082,15.

**Lo que no está acá, y por qué:**

- **No se guarda** el medio de pago, el IVA, la caja, el cajero, el número de transacción, el CAE,
  el número de pago, la dirección fiscal ni la marca de oferta: nada de eso se usa, y algunos datos
  identifican cuentas de Carlos.
- **No se lee el contenido del envase** (800 g, 2,25 L): con productos que no se agrupan entre
  envases distintos, no se usaría. El contenido puede quedar dentro del nombre (R6.1).
- **Nada se inventa:** lo que no se pudo leer queda vacío y marcado (constitución, IV).

## 1. Qué recibe y qué devuelve

- **R1.1** **Recibe un ticket:** una o varias imágenes del mismo ticket, en orden (las fotos de la
  cámara o las páginas e imágenes de un mail), o el texto de un mail que trae el ticket escrito
  (03 · R3.3).
- **R1.2** **Devuelve la compra leída:**
  - el comercio: su nombre comercial (el del encabezado, «Diarco Barrio») y su CUIT;
  - la sucursal: su número, si lo trae, y la dirección del local donde se compró, que no es la
    dirección fiscal («383 · Av. San Martín 546», no «Maipú 510»);
  - la fecha y la hora;
  - el número de comprobante («02809-00202637»);
  - cada renglón: la descripción, el código, la cantidad o el peso, el precio unitario, el importe,
    sus descuentos (cada uno con su nombre y su importe) y un nombre limpio propuesto (R6.1);
  - los descuentos sobre la compra entera, cada uno con su nombre y su importe;
  - el subtotal, el total y la cantidad de unidades que dice el ticket.
- **R1.3** **Lo que no pudo leer queda vacío y marcado,** nunca completado con un valor supuesto.
- **R1.4** **Un ticket en varias imágenes** se lee entero: el pedazo que se repite entre dos fotos
  (la leche, en las dos mitades del ticket de Diarco) se cuenta una sola vez.
- **R1.5** **Cada lectura queda registrada** con el lector que la hizo, cuántas imágenes tenía, cuánto
  tardó, cuánto costó y si se pudo leer o por qué no (08 · R3).

- **R1.6** **Mientras lee, el lector informa sus pasos, si puede:** «Comercio y fecha», «Productos y
  descuentos» y «Comprobar el total» (03 · R2.9). No informa un porcentaje. Un lector que no puede
  informarlos no está obligado.

## 2. El código QR

- **R2.1** **Si el ticket trae el QR fiscal y se puede leer,** se lee sin mandarlo a nadie: da el
  CUIT, la fecha, el número de comprobante y el total.
- **R2.2** **El QR manda:** si no coincide con lo leído en el CUIT, la fecha, el número o el total,
  vale el del QR, el dato queda marcado «según el QR» y el ticket pasa por revisión (03 · R4.1).
- **R2.3** **Sin QR, o con un QR que no se puede leer,** se sigue sin él; no es obligatorio.
- **R2.4** **Con el QR se reconoce un ticket repetido antes de leerlo** (03 · R5.2).

## 3. Los controles

Todo ticket leído se controla solo (constitución, IV). Lo que no pasa un control queda marcado en su
lugar y el ticket pasa por revisión (03 · R4.1).

- **R3.1** **Cada renglón:** la cantidad por el precio unitario da el importe, con hasta un centavo de
  diferencia por el redondeo (1,095 kg × $ 25.499,00 = $ 27.921,405, que el ticket dice
  $ 27.921,41: pasa). Si no, se marca el renglón.
- **R3.2** **La cantidad de unidades:** la suma de las cantidades de los renglones por unidad, más uno
  por cada renglón por peso, tiene que dar la que dice el ticket (en Diarco: 1 + 1 + 1 + 2 + 3 + 1 =
  9). Si no coincide, se marca. Si el ticket no la trae, este control no se hace.
- **R3.3** **El cierre:** los importes de los renglones menos todos los descuentos tienen que dar el
  total impreso, con una diferencia de hasta la **tolerancia** (08 · R2.1, que arranca en $ 100). En
  Diarco, los renglones suman $ 89.097,01 y, menos $ 12.014,86 de descuentos, dan $ 77.082,15, igual
  al total impreso. El subtotal impreso ($ 89.097,00) no se usa: trae el redondeo del comercio. Si la
  diferencia pasa la tolerancia, el ticket «no cierra por $ X».
- **R3.4** **Los descuentos del pie** (el bloque «Descuentos» al final del ticket) son el resumen de
  los descuentos de los renglones y no se restan otra vez. Un descuento del pie que no figura en
  ningún renglón es un descuento sobre la compra entera. Uno que figura en los renglones pero cuyo
  importe no coincide con la suma de ellos, se marca.
- **R3.5** **Lo indispensable:** sin comercio (ni CUIT ni nombre), sin fecha o sin total, el ticket no
  se puede guardar solo; esos datos quedan marcados.
- **R3.6** **El CUIT tiene un dígito verificador:** uno que no lo cumple se toma como no leído.
- **R3.7** **Un ticket que pasa todos los controles «cierra»** y se guarda solo (03 · R2.3).
- **R3.8** **Una fecha dudosa:** una fecha posterior a hoy, o de más de un año atrás, queda marcada:
  lo más probable es que se haya leído mal un dígito.

## 4. Los renglones

- **R4.1** **Dos renglones del mismo producto se juntan en un ítem** solo si tienen el mismo código,
  la misma descripción y el mismo precio unitario (o por kilo): se suman la cantidad o el peso, el
  importe y los descuentos. Si algo difiere, quedan como ítems separados: ante la duda, son
  distintos. Los dos bifes de Diarco quedan en un ítem de 2,060 kg, $ 52.527,95 de importe y
  $ 7.879,20 de descuento. Los controles R3.1 y R3.2 se hacen antes de juntar.
- **R4.2** **Una devolución o un renglón anulado** (en negativo) resta del ítem con el mismo código y
  el mismo precio. Si lo deja en cero, el ítem no se guarda. Si no hay de dónde restar, queda como un
  ítem en negativo.
- **R4.3** **Bolsas, recargos, envío y otros renglones** que no son mercadería son ítems comunes.
- **R4.4** **Un producto por peso** (el ticket dice «x Kg» o la cantidad tiene decimales) va en kilos,
  con hasta tres decimales, y su precio unitario es el del kilo.
- **R4.5** **El código** es el código de barras si tiene 8, 12 o 13 dígitos y su dígito verificador
  es correcto; si no, es el código interno del comercio (el 17637 del bife). Un renglón sin código
  queda sin código, sin marca: hay comercios que no lo imprimen.

## 5. Las lecturas que fallan

- **R5.1** **Una imagen que no se puede leer** (borrosa, cortada, que no es un ticket): «No se pudo
  leer este ticket: <motivo>», con «Sacar otra» (solo si vino de la cámara; 03 · R2.7), «Completar a
  mano» si se leyó algo, que lleva a la revisión con lo leído (03 · R4), y siempre «Descartar»
  (03 · R2.8).
- **R5.2** **Una lectura que no termina** porque el lector no responde, la cuenta de la IA se quedó
  sin saldo o se cortó la conexión: «No se pudo leer: <motivo>», con «Reintentar» y «Descartar». La
  foto se conserva hasta que se lea o se descarte. Sin saldo: «La cuenta de la IA no tiene saldo:
  cargale saldo y tocá Reintentar».
- **R5.3** **Una lectura que tarda más de 2 minutos** se da por fallida, como R5.2.
- **R5.4** **Una lectura fallida cuesta lo que haya cobrado el lector** y queda en el gasto de
  lecturas (08 · R3).

## 6. El nombre limpio

- **R6.1** **Para cada renglón, el lector propone un nombre limpio:** marca, tipo y contenido, en
  castellano y con mayúsculas normales («Leche La Serenísima entera ultra 1 L» para «Leche LS Ultra
  Entera Fortificada c/ vitaminas 3 Sachet 1L»). Se usa solo si el producto es nuevo (06 · R2.1); la
  descripción del ticket se guarda igual en el ítem.

## 7. El lector elegido

- **R7.1** **Lee siempre un solo lector, el elegido** en Configuración (08 · R1). En la versión 1 hay
  uno solo, la IA.
- **R7.2** **Cambiar de lector** vale para los tickets que se lean desde entonces; las compras ya
  guardadas no cambian.
- **R7.3** **Sin la clave de la IA, o con una que no anda,** la lectura falla como R5.2: «Falta
  configurar la clave de la IA: cargala en Configuración». La clave y el modelo se cargan en
  Configuración (08 · R7); la próxima lectura usa los nuevos.

## Escenarios

### Lo que se lee

- **E01** **Dado** el ticket de Diarco en una foto, **cuando** se lee, **entonces** devuelve
  «Diarco Barrio», CUIT 30-60737179-9, sucursal «383 · Av. San Martín 546», 06/12/2026 18:54,
  comprobante 02809-00202637, seis renglones con sus códigos y descuentos, subtotal $ 89.097,00,
  total $ 77.082,15 y 9 unidades.
- **E02** **Dado** el ticket de Diarco en dos fotos que se pisan en la leche, **cuando** se lee,
  **entonces** la leche aparece una sola vez y el resultado es igual al de E01.
- **E03** **Dado** un renglón con el precio unitario borroso, **cuando** se lee, **entonces** el
  precio queda vacío y marcado, nunca calculado por el lector.
- **E04** **Dado** el ticket de Diarco, **cuando** se lee, **entonces** no se guarda Mercado Pago, ni
  el IVA contenido, ni el CAE, ni la dirección de Maipú 510.
- **E05** **Dado** el renglón de la leche, **cuando** se lee, **entonces** propone el nombre «Leche La
  Serenísima entera ultra 1 L» y guarda igual la descripción del ticket.

### El QR

- **E06** **Dado** un ticket cuyo QR dice total $ 77.082,15 y la lectura $ 77.032,15, **cuando** se
  controla, **entonces** el total es $ 77.082,15, marcado «según el QR», y el ticket pasa por revisión.
- **E07** **Dado** un ticket con el QR cortado, **cuando** se lee, **entonces** se sigue sin él y, si
  todo lo demás cierra, se guarda solo.

### Los controles

- **E08** **Dado** el ticket de Diarco, cuyos renglones suman un centavo más que el subtotal impreso,
  **cuando** se controla con la tolerancia de $ 100, **entonces** cierra: renglones menos descuentos
  dan $ 77.082,15, el total impreso.
- **E09** **Dado** un ticket con un renglón 3 × $ 2.597,87 que dice $ 7.493,61, **cuando** se
  controla, **entonces** ese renglón queda marcado y el ticket pasa por revisión.
- **E10** **Dado** un ticket que dice 9 unidades y cuyos renglones dan 8, **cuando** se controla,
  **entonces** se marca la cantidad de unidades.
- **E11** **Dado** un ticket que no cierra por $ 250 con la tolerancia en $ 100, **cuando** se
  controla, **entonces** «no cierra por $ 250,00» y pasa por revisión.
- **E12** **Dado** el pie de Diarco con «15 % Billeteras Virtuales $ 4.135,66», igual a la suma de los
  tres renglones con ese descuento, **cuando** se controla, **entonces** no se resta de nuevo.
- **E13** **Dado** un pie con «Cupón $ 500» que no figura en ningún renglón, **cuando** se lee,
  **entonces** queda como descuento sobre la compra entera y se resta para el cierre.
- **E14** **Dado** un ticket sin fecha legible, **cuando** se controla, **entonces** la fecha queda
  marcada y el ticket no se guarda solo aunque cierre.
- **E15** **Dado** un CUIT leído con un dígito cambiado, **cuando** se controla el dígito
  verificador, **entonces** se toma como no leído y queda marcado.

### Los renglones

- **E16** **Dado** los dos renglones del bife (17637, misma descripción, $ 25.499,00 el kilo),
  **cuando** se leen, **entonces** quedan en un ítem de 2,060 kg, $ 52.527,95 y $ 7.879,20 de
  descuento.
- **E17** **Dado** dos renglones de Coca Cola con el mismo código, uno a $ 4.499,00 y otro a
  $ 4.999,00, **cuando** se leen, **entonces** quedan como dos ítems.
- **E18** **Dado** un renglón de 2 yogures y una anulación de 1 del mismo código y precio, **cuando**
  se lee, **entonces** queda un ítem de 1 yogur.
- **E19** **Dado** una anulación que deja un ítem en cero, **cuando** se lee, **entonces** ese ítem no
  se guarda.
- **E20** **Dado** «Bolsa $ 50», **cuando** se lee, **entonces** es un ítem común de 1 un. a $ 50,00.
- **E21** **Dado** el código 7790895000997, **cuando** se lee, **entonces** es un código de barras; el
  17637, un código interno.

### Las lecturas que fallan

- **E22** **Dado** una foto de una mesa, **cuando** se lee, **entonces** «No se pudo leer este ticket:
  la foto no parece un ticket», con «Sacar otra» y «Descartar».
- **E23** **Dado** una foto borrosa de la que se leyó el comercio y el total, **cuando** falla,
  **entonces** ofrece «Sacar otra», «Completar a mano» y «Descartar».
- **E24** **Dado** la cuenta de la IA sin saldo, **cuando** se lee un ticket, **entonces** «No se pudo
  leer: la cuenta de la IA no tiene saldo: cargale saldo y tocá Reintentar», y la foto se conserva.
- **E25** **Dado** una lectura que lleva 2 minutos sin respuesta, **cuando** se cumple el plazo,
  **entonces** se da por fallida, con «Reintentar».
- **E26** **Dado** una lectura fallida que el lector cobró, **cuando** se mira el gasto de lecturas,
  **entonces** aparece con su costo y «no se pudo leer».
- **E27** **Dado** hoy 08/12/2026, **cuando** se lee un ticket con fecha 06/12/2025, **entonces** la
  fecha queda marcada y el ticket pasa por revisión aunque cierre; con fecha 06/12/2026, no.
- **E28** **Dado** un lector que no informa sus pasos, **cuando** lee un ticket, **entonces** igual
  devuelve la compra leída, y los pasos se tildan juntos al terminar (03 · R2.9).
