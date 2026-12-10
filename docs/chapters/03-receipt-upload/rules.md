# 03 · Cargar un ticket: reglas

Cómo llega un ticket a la aplicación (con la cámara o por mail), qué pasa mientras se lee, cuándo se
guarda solo y cuándo pasa por revisión, qué pasa con un ticket repetido y qué queda de la foto.

La vara es anotar a mano (constitución, II): un ticket que cierra se guarda solo, con un aviso corto;
solo el que no cierra, o tiene algo dudoso, pasa por revisión.

**Lo que no está acá, y por qué:**

- **No se elige una foto de la galería:** el ticket se saca con la cámara de la aplicación, o llega
  por mail (R3).
- **No se carga sin conexión:** la foto no queda esperando en el celular a que vuelva la señal.
- **No se cargan compras a mano, sin ticket:** solo se completa a mano lo que el lector no pudo leer
  de un ticket (R4.3).
- **No se guarda la foto original:** se lee y se borra; queda una copia muy chica (R6;
  constitución, V).

## 1. Sacar el ticket

- **R1.1** **«Cargar ticket»** (00 · R2.1) abre la cámara de la aplicación.
- **R1.2** **Después de la primera foto:** se ve la foto con «Leer ticket · 1 foto», «Agregar otra
  parte» (para un ticket largo), «Volver a sacar» y «Cancelar» (descarta todo, sin confirmación: no
  se leyó nada). Con una sola foto no se pasa por la lista de partes.
- **R1.3** **Las fotos van en orden,** hasta 20 por ticket. Cada foto de más cuesta un poco más de
  lectura. Con 20 fotos, «Agregar otra parte» se apaga y dice «Llegaste al tope de 20 fotos por
  ticket: leé este y cargá el resto como otro ticket».
- **R1.4** **Sin conexión, no se carga:** «Cargar ticket» está apagado (00 · R2.1). Si la conexión se
  corta mientras se mandan las fotos: «No se pudo mandar el ticket», con «Reintentar» y «Descartar»;
  las fotos se conservan hasta entonces, mientras la aplicación siga abierta (R1.8).
- **R1.5** **Las fotos se mandan achicadas,** lo justo para que se lean bien, y sin los datos que el
  celular les agrega (ubicación, modelo).
- **R1.6** **La lista de partes:** desde la segunda foto, cada parte aparece en una lista, en orden,
  con su número y su miniatura, y con «Repetir» (saca de nuevo solo esa parte, que queda en su lugar)
  y «Borrar» (la quita, sin confirmación, y las siguientes se renumeran). Abajo, «Agregar otra parte»
  y «Leer ticket · N fotos». Si se borran todas menos una, se sigue como con una sola foto (R1.2).
- **R1.7** **Oculta:** un envío de fotos ya empezado termina aunque la aplicación se oculte; mientras
  está oculta no se empieza a mandar ninguna parte nueva, y el envío sigue al volver (00 · R3.7).
- **R1.8** **Si la aplicación se cierra a mitad del envío,** las fotos que no se mandaron se pierden:
  viven solo mientras la aplicación está abierta. Al volver a abrirla, ese ticket dice «Se cerró la
  aplicación antes de mandar las fotos: sacá las fotos de nuevo» y ofrece solo «Descartar».

## 2. Leer y guardar

- **R2.1** **Al tocar «Leer ticket»** se vuelve a Inicio, con el ticket «Leyendo…» en los tickets en
  curso. Se puede cargar otro enseguida, sin esperar.
- **R2.2** **Los tickets en curso** son los que se están leyendo, los que esperan revisión, los
  repetidos y los que no se pudieron leer o mandar (R1.4). Cada uno sigue su camino aunque se cargue otro o se oculte
  la aplicación (00 · R3.7).
- **R2.3** **Un ticket que cierra** (02 · R3.7) se guarda solo: sale de los tickets en curso y
  aparece un aviso corto, en cualquier pantalla, con el logo chico del comercio o su inicial al lado
  del nombre (05 · R1.6): «Guardada: Diarco Barrio · 06/12 · $ 77.082,15 · 5
  productos · Las cuentas cierran», con «Ver», que abre la compra (04 · pantalla 2). El aviso se va solo a los 8 segundos.
- **R2.4** **Un ticket que no cierra, o tiene algo marcado,** queda «Para revisar» (R4).
- **R2.5** **Un ticket que no se pudo leer** queda «No se pudo leer», con sus opciones (02 · R5).
- **R2.6** **Varios avisos juntos** (por ejemplo, al abrir la aplicación con tickets de mail ya
  leídos) se resumen en uno: «Se guardaron 2 tickets · 1 para revisar».
- **R2.7** **«Sacar otra»,** en un ticket de la cámara que no se pudo leer (02 · R5.1), abre la
  cámara. Al tocar «Leer ticket», las fotos nuevas reemplazan a las del ticket fallido; con «Cancelar», el
  ticket fallido queda como estaba.
- **R2.8** **«Descartar»,** en un ticket que no se pudo leer o mandar, pide la misma confirmación que
  en la revisión (R4.6; 00 · R3.6): se pierde la foto.
- **R2.9** **Mientras se lee,** el ticket muestra tres pasos que se van tildando a medida que el
  lector los termina: «Comercio y fecha», «Productos y descuentos» y «Comprobar el total». No hay
  porcentaje: no se puede saber cuánto falta. Si el lector no informa sus pasos (02 · R1.6), se
  muestran igual y se tildan juntos al terminar.

## 3. Los tickets por mail

- **R3.1** **Carlos reenvía el mail del ticket a la dirección de tickets de Super Tickets,** que se ve
  en Configuración (08 · R5.1).
- **R3.2** **Solo se aceptan los mails que reenvía Carlos desde su dirección,** que se carga en
  Configuración con los demás datos de la casilla (08 · R7). Los demás se descartan sin leerlos (no se paga la lectura) y sin avisar.
- **R3.3** **Qué es un ticket en un mail:** si el mail trae algún PDF, cada PDF es un ticket (uno de
  varias páginas es un ticket en varias páginas, hasta 20) y las imágenes adjuntas no cuentan: suelen ser logos
  o firmas. Sin ningún PDF, cada imagen adjunta es un ticket. Sin adjuntos, el ticket es el texto del
  mail.
- **R3.4** **Se trata igual que uno de la cámara:** se lee, se controla, se guarda solo si cierra o
  queda para revisar (R2.3, R2.4), y puede ser un repetido (R5). Como la aplicación puede estar
  cerrada, el aviso aparece la próxima vez que se abre (R2.6).
- **R3.5** **La fecha de la compra es la del ticket,** no la del mail.
- **R3.6** **Un mail de Carlos que no es un ticket** queda «No se pudo leer», con «Descartar» (no hay
  «Sacar otra»).
- **R3.7** **Un PDF de más de 20 páginas** no se lee (no se paga): queda «No se pudo leer: el PDF
  tiene más de 20 páginas; mandá solo las páginas del ticket», con «Descartar».

## 4. Revisar

- **R4.1** **Pasa por revisión un ticket que:** no cierra (02 · R3.3); tiene un renglón marcado
  (02 · R3.1); no coincide en la cantidad de unidades (02 · R3.2) o en los descuentos del pie
  (02 · R3.4); tiene un dato que corrigió el QR (02 · R2.2); le falta el comercio, la fecha o el total
  (02 · R3.5); tiene una fecha posterior a hoy o de más de un año atrás (02 · R3.8); no trae CUIT y su nombre no es el de un comercio sin CUIT ya creado (05 · R1.4); o se
  completa a mano después de una lectura fallida (02 · R5.1).
- **R4.2** **La revisión muestra:** arriba, la cuenta completa: Productos (la suma de los importes),
  Descuentos, Calculado (la resta), Total leído y la diferencia, que se actualiza con cada corrección;
  debajo, una etiqueta por cada cosa a mirar («No cierra por $ 1.250,00», «1 dato dudoso», «Fecha a
  verificar», «La fecha la corrigió el QR», «Falta la sucursal»), que al tocarla lleva a ese dato;
  después, el comercio, la sucursal, la fecha y la hora, el número
  de comprobante y el total; los renglones con lo marcado resaltado; y la foto original, para
  compararla, con zoom.
- **R4.3** **Se puede corregir todo:** el comercio (de la lista de comercios, o uno nuevo con su
  nombre si el ticket no trae CUIT: 05 · R1.4), la sucursal, la fecha, la hora, el número, el total y
  cada renglón (descripción, código, cantidad, precio unitario, importe y descuentos); agregar y quitar
  renglones y descuentos. Al cambiar algo se vuelven a hacer los controles y se ve enseguida si ya
  cierra.
- **R4.4** **«Guardar»** guarda la compra aunque siga sin cerrar: queda marcada «no cierra por $ X»
  (04 · R1.4). Sin comercio, sin fecha o sin total no se puede guardar, y se dice qué falta.
- **R4.5** **Se puede dejar para después:** el ticket sigue «Para revisar», con su foto y con lo ya
  corregido, hasta que se guarde o se descarte.
- **R4.6** **«Descartar»** pide confirmación, porque se pierden la foto y la lectura: «¿Descartar
  este ticket? Se borra la foto y no se guarda nada».
- **R4.7** **Sin conexión,** la revisión se puede mirar pero no guardar (00 · R3.2).

## 5. Los tickets repetidos

- **R5.1** **Un ticket es repetido** si ya hay una compra guardada del mismo CUIT con el mismo número
  de comprobante; si no tiene número, del mismo CUIT, la misma fecha y hora y el mismo total. Sin
  CUIT, vale el mismo comercio en su lugar.
- **R5.2** **Si el QR se lee, el repetido se reconoce antes de leer el ticket,** y la lectura no se
  paga. Si no, se reconoce después de leerlo.
- **R5.3** **El aviso:** «Ya cargaste este ticket», con la compra guardada y el ticket nuevo lado a
  lado (comercio, sucursal, fecha, número de comprobante y total), para compararlos antes de elegir
  «Reemplazar» o «Descartar el nuevo»; también «Ver la anterior». La elección es la confirmación
  (00 · R3.6).
- **R5.4** **«Reemplazar»** sigue con la nueva: se lee si todavía no se leyó, y se guarda sola si
  cierra o queda para revisar. La compra anterior, con sus correcciones y su copia, se borra recién
  cuando la nueva queda guardada; los productos, los nombres que Carlos les puso y las uniones
  (06 · R3) se conservan. Si la lectura nueva falla o el ticket nuevo se descarta, la anterior queda
  intacta.
- **R5.5** **«Descartar el nuevo»** descarta el ticket nuevo, con su foto, sin guardar nada.
- **R5.6** **Un repetido que llega por mail** queda en los tickets en curso como «Repetido», con las
  mismas opciones.
- **R5.7** **También se controla al guardar desde la revisión:** si con lo corregido (el comercio, el
  número, la fecha o el total) el ticket resulta repetido, en lugar de guardarse aparece el aviso de
  R5.3.

## 6. La foto y su copia

- **R6.1** **La foto original se borra** cuando el ticket se guarda o se descarta.
- **R6.2** **Al guardar queda una copia muy chica,** en blanco y negro y apenas legible, de cada foto
  o página, en orden. Si el ticket vino en el texto de un mail, la copia es ese texto.
- **R6.3** **La copia dura lo que dura la compra:** se borra con ella, y si la compra se reemplaza por
  un repetido, se reemplaza también la copia.
- **R6.4** **La copia no va en la planilla** (09).

## Escenarios

### Sacar y leer

- **E01** **Dado** Inicio con conexión, **cuando** Carlos toca «Cargar ticket», **entonces** se abre la
  cámara.
- **E02** **Dado** una foto sacada, **cuando** Carlos toca «Sacar otra parte», saca otra y toca
  «Leer ticket», **entonces** el ticket se lee con las dos fotos, en orden.
- **E03** **Dado** una foto movida, **cuando** Carlos toca «Volver a sacar», **entonces** se descarta
  esa foto y la cámara queda lista para la misma parte.
- **E04** **Dado** que Carlos tocó «Leer ticket», **cuando** vuelve a Inicio, **entonces** ve el ticket
  «Leyendo…» y puede tocar «Cargar ticket» para otro.
- **E05** **Dado** que se corta la conexión al mandar las fotos, **cuando** falla, **entonces** el
  ticket queda «No se pudo mandar el ticket» con «Reintentar» y las fotos se conservan.
- **E06** **Dado** dos tickets leyéndose, **cuando** el segundo termina antes, **entonces** se guarda
  (o queda para revisar) sin esperar al primero.

### Guardar solo

- **E07** **Dado** el ticket de Diarco, que cierra, **cuando** se termina de leer, **entonces** se
  guarda solo, sale de los tickets en curso y aparece «Guardada: Diarco Barrio · 06/12 ·
  $ 77.082,15 · 5 productos» con «Ver».
- **E08** **Dado** el aviso de E07, **cuando** Carlos toca «Ver», **entonces** se abre esa compra.
- **E09** **Dado** que Carlos está en Gastos, **cuando** se guarda un ticket, **entonces** el aviso
  aparece igual y Gastos se actualiza.

### Por mail

- **E10** **Dado** que Carlos reenvía desde su dirección un mail con un PDF de Coto, **cuando** se lee
  y cierra, **entonces** se guarda solo y, al abrir la aplicación, ve el aviso «Guardada: Coto · …»
  con «Ver» (R2.3).
- **E11** **Dado** un mail de otra dirección a la dirección de tickets, **cuando** llega, **entonces**
  se descarta sin leer, sin costo y sin aviso.
- **E12** **Dado** un mail de Carlos con dos PDF, **cuando** se lee, **entonces** son dos tickets.
- **E13** **Dado** un mail de Carlos sin adjuntos con el ticket en el texto, **cuando** se lee,
  **entonces** se lee el texto, y la copia que queda es ese texto.
- **E14** **Dado** un mail del 10/12 con un ticket del 08/12, **cuando** se guarda, **entonces** la
  compra es del 08/12.
- **E15** **Dado** un mail de Carlos con una foto de su perro, **cuando** se lee, **entonces** queda
  «No se pudo leer» con «Descartar» y sin «Sacar otra».

### Revisar

- **E16** **Dado** un ticket que no cierra por $ 1.250, **cuando** se termina de leer, **entonces**
  queda «Para revisar: no cierra por $ 1.250,00».
- **E17** **Dado** la revisión de un ticket con un renglón marcado, **cuando** Carlos corrige el
  importe y ya cierra, **entonces** la línea de arriba pasa a «Cierra» y desaparece la marca.
- **E18** **Dado** la revisión de un ticket que sigue sin cerrar por $ 300, **cuando** Carlos toca
  «Guardar», **entonces** se guarda marcada «no cierra por $ 300,00».
- **E19** **Dado** la revisión de un ticket sin fecha, **cuando** Carlos toca «Guardar», **entonces**
  no se guarda y dice «Falta la fecha».
- **E20** **Dado** un ticket para revisar, **cuando** Carlos sale sin guardar, **entonces** sigue en los
  tickets en curso, con su foto, para retomarlo.
- **E21** **Dado** la revisión, **cuando** Carlos toca «Descartar» y confirma, **entonces** el ticket
  sale de los tickets en curso, sin guardar nada, y la foto se borra.
- **E22** **Dado** un ticket sin CUIT (un comprobante no fiscal), **cuando** se revisa, **entonces** se
  elige el comercio de la lista o se crea uno nuevo con su nombre.
- **E23** **Dado** una lectura fallida que leyó el comercio y el total, **cuando** Carlos toca
  «Completar a mano», **entonces** se abre la revisión con eso cargado y lo demás vacío y marcado.

### Repetidos

- **E24** **Dado** el ticket de Diarco ya guardado y su QR legible, **cuando** Carlos le saca otra foto
  y toca «Leer ticket», **entonces** se avisa «Ya cargaste este ticket» antes de leerlo y no hay costo de
  lectura.
- **E25** **Dado** el aviso de repetido, **cuando** Carlos toca «Reemplazar», **entonces** se lee la
  nueva y, si cierra, se guarda sola, y recién entonces se borra la compra anterior con su copia.
- **E26** **Dado** el aviso de repetido, **cuando** Carlos toca «Descartar el nuevo», **entonces** no se
  guarda nada y la foto se borra.
- **E27** **Dado** un ticket sin número de comprobante y sin QR, igual a uno guardado en CUIT, fecha,
  hora y total, **cuando** se lee, **entonces** se avisa que es repetido.
- **E28** **Dado** dos compras el mismo día en la misma sucursal, con números de comprobante
  distintos, **cuando** se carga la segunda, **entonces** no es repetido.

### La foto y la copia

- **E29** **Dado** un ticket en dos fotos que se guarda, **cuando** se abre su compra, **entonces** hay
  dos copias chicas, en orden, y la foto original ya no existe.
- **E30** **Dado** una compra guardada, **cuando** se borra, **entonces** se borran también sus copias.

### Lo que cruza reglas

- **E31** **Dado** un ticket de la cámara que quedó «No se pudo leer», **cuando** Carlos toca «Sacar
  otra», saca la foto y toca «Leer ticket», **entonces** el ticket se lee con la foto nueva y la anterior se
  borra; si en la cámara toca «Cancelar», el ticket sigue «No se pudo leer».
- **E32** **Dado** un ticket «No se pudo leer» o «No se pudo mandar el ticket», **cuando** Carlos toca
  «Descartar», **entonces** se le pide confirmación y, al confirmar, se borran sus fotos.
- **E33** **Dado** la revisión de un ticket de Diarco cuyo número de comprobante no se leyó, **cuando**
  Carlos escribe 02809-00202637, que ya está guardado, y toca «Guardar», **entonces** no se guarda y
  aparece «Ya cargaste este ticket», con «Ver la anterior», «Reemplazar» y «Descartar el nuevo».
- **E34** **Dado** un mail de Carlos con dos PDF, uno que cierra y otro ya cargado, **cuando** se leen,
  **entonces** el primero se guarda solo y el segundo queda «Repetido» en los tickets en curso: cada
  uno sigue su camino.
- **E35** **Dado** la revisión de un ticket en la que Carlos ya corrigió un importe, **cuando** sale
  sin guardar y vuelve más tarde, **entonces** el importe corregido sigue ahí.

### Lo que agregó la revisión del análisis

- **E36** **Dado** que Carlos eligió «Reemplazar», **cuando** la lectura nueva falla y él descarta el
  ticket, **entonces** la compra anterior sigue intacta, con sus correcciones y su copia.
- **E37** **Dado** un producto al que Carlos le cambió el nombre, comprado en la compra que se
  reemplaza, **cuando** la nueva queda guardada, **entonces** el producto sigue con el nombre que le
  puso Carlos.
- **E38** **Dado** un mail de Carlos con un PDF y dos imágenes, **cuando** se lee, **entonces** hay un
  solo ticket, el del PDF; con solo las dos imágenes, serían dos tickets.
- **E39** **Dado** hoy 08/12/2026 y un ticket leído con fecha 08/12/2027 que cierra, **cuando** se
  controla, **entonces** la fecha queda marcada y el ticket pasa por revisión en lugar de guardarse
  solo.

### Lo que agregaron las mejoras aprobadas por Carlos

- **E40** **Dado** una sola foto sacada, **cuando** Carlos la mira, **entonces** ve «Leer ticket · 1
  foto» sin pasar por la lista de partes.
- **E41** **Dado** tres partes en la lista, **cuando** Carlos toca «Repetir» en la 2 y saca otra foto,
  **entonces** la nueva queda como parte 2, entre la 1 y la 3.
- **E42** **Dado** tres partes en la lista, **cuando** Carlos toca «Borrar» en la 2, **entonces**
  quedan dos, la antigua 3 pasa a ser la 2, y abajo dice «Leer ticket · 2 fotos».
- **E43** **Dado** un ticket leyéndose, **cuando** el lector terminó con el comercio y la fecha,
  **entonces** «Comercio y fecha» aparece tildado y los otros dos pasos no, sin porcentaje.
- **E44** **Dado** un lector que no informa sus pasos, **cuando** termina la lectura, **entonces** los
  tres pasos se tildan juntos.
- **E45** **Dado** el ticket de Diarco, que cierra, **cuando** se guarda, **entonces** el aviso dice
  «Guardada: Diarco Barrio · 06/12 · $ 77.082,15 · 5 productos · Las cuentas cierran».
- **E46** **Dado** la revisión de un ticket cuyos productos suman $ 89.097,01, con $ 12.014,86 de
  descuentos y un total leído de $ 75.832,15, **cuando** se abre, **entonces** arriba se ve Productos
  $ 89.097,01, Descuentos −$ 12.014,86, Calculado $ 77.082,15, Total leído $ 75.832,15 y la diferencia
  $ 1.250,00.
- **E47** **Dado** la revisión con las etiquetas «1 dato dudoso» y «Falta la sucursal», **cuando**
  Carlos toca «Falta la sucursal», **entonces** la pantalla lo lleva a la sucursal.
- **E48** **Dado** un ticket repetido, **cuando** aparece el aviso, **entonces** se ven lado a lado la
  compra guardada y el ticket nuevo, con su comercio, sucursal, fecha, número de comprobante y total,
  antes de elegir «Reemplazar» o «Descartar el nuevo».

### Lo que agregó el diseño técnico

- **E49** **Dado** un ticket con 20 fotos, **cuando** Carlos quiere agregar otra parte, **entonces**
  «Agregar otra parte» está apagado y dice el tope y qué hacer.
- **E50** **Dado** un mail de Carlos con un PDF de 25 páginas, **cuando** llega, **entonces** no se lee,
  no cuesta nada y queda «No se pudo leer: el PDF tiene más de 20 páginas; mandá solo las páginas del
  ticket».
- **E51** **Dado** un ticket de tres fotos que empezó a mandarse, **cuando** Carlos oculta la
  aplicación, **entonces** el envío ya empezado termina; si quedaba una parte sin empezar, sale al
  volver.
- **E52** **Dado** un ticket mandándose, **cuando** la aplicación se cierra (el sistema la cierra o
  Carlos la cierra) antes de terminar, **entonces** al volver a abrirla ese ticket dice «Se cerró la
  aplicación antes de mandar las fotos: sacá las fotos de nuevo» y solo ofrece «Descartar».
