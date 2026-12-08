# Preguntas para Carlos: tanda 1

Archivo de trabajo del análisis (etapa 1). Cuando Carlos contesta, cada respuesta pasa a la regla
del capítulo que toca y este archivo se borra.

Carlos: van agrupadas por capítulo y primero las que cambian la estructura. En casi todas hay
opciones y mi recomendación (**→**) con el porqué; si te sirve, contestá con el número y la letra
(«P7: b»). Donde no estás de acuerdo o falta una opción, decímelo con tus palabras. Lo técnico
(dónde se aloja, la base de datos, con qué se programa) no te lo pregunto: lo decide el arquitecto.

Para las cuentas uso el ticket de Diarco Barrio del 06/12/2026 que mandaste.

---

## General (cruza toda la aplicación)

**P1. ¿Qué tickets entran?**
a) Solo de supermercados.
b) Cualquier compra con ticket y renglones: supermercado, farmacia, verdulería, dietética, ferretería.
c) Cualquier gasto, aunque no tenga renglones (nafta, una factura de luz).
**→ b.** Al lector le da lo mismo y el análisis por categoría ya separa «farmacia» de «almacén». La
c convierte la aplicación en un registro de finanzas personales, que es otra cosa.

**P2. ¿Cuántos tickets cargarías por mes y de qué comercios?** (Por ejemplo: «unos 12; Diarco,
Coto, el chino de la esquina y la verdulería».) Sirve para estimar cuánto vas a gastar en la IA y
para conseguir tickets de cada formato para las pruebas. ¿Alguno da el ticket solo por mail o en
PDF, o escrito a mano?

**P3. ¿Las compras son todas «de la casa», o a veces comprás para otro** (un familiar, el trabajo)
y no querés que cuente en tus gastos?
a) Todo cuenta.
b) Una compra se puede marcar «no cuenta en el análisis» (se guarda igual).
**→ b** si te pasa; si no te pasa nunca, a, y nos ahorramos el detalle.

**P4. ¿Tenés compras anteriores que quieras traer** (una planilla, una libreta, tickets viejos
guardados)? Si son tickets en papel, se cargarían como cualquier otro; si es una planilla, decime
qué columnas tiene.

---

## 02 · Lector de tickets

**P5. ¿Qué datos del ticket se guardan?** Te propongo tres grupos:
- **Siempre:** comercio, fecha y hora; por ítem: descripción, código (de barras o interno),
  cantidad o peso, precio unitario, importe, descuentos con su nombre; el total y el medio de pago.
- **También, porque sirven para algo:** CUIT y sucursal (reconocer el comercio, P25); número de
  comprobante (detectar duplicados, P17); alícuota de IVA por ítem (separa alimentos básicos al
  10,5 % del resto); la marca de oferta «*»; el subtotal, el ahorro total y la cantidad de unidades
  (sirven para controlar la lectura y no se muestran aparte).
- **No se guarda:** caja, cajero, número de transacción, número de pago de Mercado Pago, CAE, IVA
  contenido de la Ley 27.743, dirección fiscal y fecha de inicio de actividades.
a) Como lo propongo. b) Todo lo que trae el ticket. c) Solo «siempre».
**→ a.** Guardar todo no suma ningún análisis y suma datos personales (el número de pago identifica
tu cuenta).

**P6. ¿Cuánto puede no cerrar un ticket y darse igual por bueno?** En el de Diarco, los renglones
suman $ 89.097,01 y el ticket dice $ 89.097,00; subtotal menos descuentos da $ 77.082,14 y el total
dice $ 77.082,15. Es el redondeo del comercio.
a) Tiene que cerrar exacto: este ticket quedaría «para revisar».
b) Se acepta hasta 1 centavo por renglón (acá, hasta 6 centavos); más que eso, «para revisar».
c) Se acepta hasta un monto fijo ($ 1).
**→ b:** crece con el largo del ticket, como el redondeo, y un error de lectura de verdad (un 1 leído
como 7) siempre da mucho más. El total que vale es siempre el impreso.

**P7. ¿Qué otros controles hace el lector?** Propongo, además de P6, que cada renglón cumpla
cantidad × precio unitario = importe (1,095 × 25.499 = 27.921,41) y que la cantidad de unidades
coincida (acá 9: los dos bifes cuentan como 1 cada uno). Lo que no cumple queda marcado en ese
renglón. ¿De acuerdo? **→ sí:** señalan el renglón exacto que hay que mirar, en lugar de un «no
cierra» general.

**P8. Un ticket largo que no entra en una foto:**
a) Una sola foto por ticket; si no entra, se aleja el celular.
b) Hasta 3 fotos del mismo ticket, en orden (como las dos mitades que mandaste), que se leen juntas.
**→ b.** Las mitades se leen mucho mejor que el ticket entero de lejos. Desventaja: cada foto de más
cuesta (la IA cobra por imagen) y hay que cuidar que los renglones del corte no se lean dos veces.

**P9. Una foto que no se puede leer** (borrosa, cortada, no es un ticket):
a) Se avisa qué pasó y se ofrece sacar otra.
b) Lo mismo, y además «completar a mano» con lo poco que se leyó.
**→ b.** Ojo: la lectura fallida igual se paga; si lo que falta es el comercio, la fecha o el total,
no se puede confirmar sin completarlo.

**P10. El código QR del ticket.** Todo comprobante fiscal argentino trae un QR de ARCA con el CUIT
del comercio, la fecha, el punto de venta, el número de comprobante y el total. Se puede leer en el
celular, gratis y sin mandar nada afuera. No trae los renglones, así que no reemplaza a la IA, pero
sirve para: detectar un duplicado **antes** de pagar la lectura, confirmar total y fecha, y
reconocer el comercio por su CUIT.
a) Usarlo cuando se ve en la foto.
b) No usarlo.
**→ a.** Es gratis y da un control que no depende del lector. Desventaja: no todos los tickets lo
traen bien impreso (el tuyo está cortado abajo), así que nunca es obligatorio.

---

## 03 · Cargar un ticket

**P11. ¿De dónde sale la foto?**
a) Solo la cámara, en el momento.
b) La cámara o una foto que ya está en la galería.
c) Además, «Compartir» desde otra aplicación (la galería, WhatsApp) hacia Supermercado.
**→ b** para empezar; c si mandás tickets por WhatsApp o los fotografiás con la cámara común. Si
algún comercio te manda el ticket en PDF (P2), se agrega aparte.

**P12. ¿Cargar varios tickets seguidos?** Por ejemplo, tres tickets de la semana: sacás las tres
fotos, se leen mientras tanto y los revisás después.
a) De a uno: se saca, se lee, se revisa, se confirma.
b) Se pueden sacar varios; cada uno queda «leyendo» y después «para revisar».
**→ b:** la lectura tarda (unos segundos a un minuto) y no tiene por qué tenerte esperando.

**P13. Sin señal en el supermercado:**
a) Hace falta conexión para cargar.
b) La foto queda guardada en el celular y se manda a leer sola cuando vuelve la conexión.
c) Como b, pero solo se manda con wifi, para no gastar datos móviles.
**→ b**, con una foto achicada (unos cientos de KB, no los 4 MB de la cámara). La c la dejaría como
opción si te preocupan los datos.

**P14. ¿Se guarda la foto de cada ticket?**
a) Sí, siempre, achicada pero legible, como respaldo de lo cargado.
b) Solo hasta confirmar la compra; después se borra.
c) Se guarda un tiempo (por ejemplo, 12 meses) y después se borra sola.
d) Se elige en cada ticket.
**→ a.** A favor: es la prueba de lo cargado (la constitución pide que todo número llegue a su
ticket, y la foto es el último paso), permite corregir algo meses después y es lo que hace falta para
comparar lectores en la versión 2 (P44). En contra: ocupa lugar (unos 300 KB por ticket, unos
40 MB por año con 10 tickets por semana, manejable gratis) y es información personal (dónde y cuándo
comprás, cómo pagás) que queda guardada en un servidor; se protege igual que el resto de los datos.
La b ahorra lugar pero deja la compra sin respaldo.

---

## 04 · Revisar y confirmar

**P15. ¿Qué se revisa antes de confirmar?**
a) Siempre se pasa por la revisión: arriba comercio, fecha, total y si cierra; abajo los renglones,
con lo dudoso resaltado y la foto a mano. Si todo cierra, se confirma con un toque.
b) Si todo cierra y no hay nada marcado, se confirma sola; la revisión queda para los que no cierran.
**→ a.** Que cierre no garantiza que la descripción o el producto estén bien (puede leer «Leche» y
unirla con el producto equivocado), y un toque no te cuesta. La b es más rápida; si después de un
tiempo ves que nunca corregís nada, se cambia.

**P16. ¿Se puede confirmar una compra que no cierra?**
a) No: hay que corregirla hasta que cierre.
b) Sí, y queda marcada «no cierra por $ X» en el historial.
**→ b.** A veces el error es del ticket o de una promoción rara, y no tiene sentido trabarte. La
diferencia queda a la vista.

**P17. Un ticket que ya cargaste (duplicado):** se reconoce por el comercio y el número de
comprobante; si no tiene, por comercio, fecha, hora y total.
a) Se rechaza.
b) Se avisa «Ya cargaste este ticket el 06/12» con un enlace a esa compra, y elegís descartarlo o
cargarlo igual.
**→ b.** Con el QR (P10) se avisa antes de leer y no se paga la lectura.

**P18. Un mismo producto en dos renglones** (los dos bifes de chorizo, 1,095 kg y 0,965 kg):
a) Se guardan como vienen: dos ítems.
b) Se juntan en un ítem de 2,06 kg.
**→ a:** queda igual que el ticket (cada número llega a su renglón) y los análisis igual los suman.

**P19. Renglones que no son productos:** bolsas, «redondeo solidario», recargos, envío de una compra
online, un renglón anulado o una devolución (renglón en negativo).
a) Se guardan como ítems comunes, con su categoría (por ejemplo, «Otros»).
b) Las devoluciones y anulaciones restan del producto; el resto, como en a.
**→ b.** Así comprar y devolver algo no figura como dos compras de ese producto.

**P20. ¿Cuándo se une cada ítem con su producto?** (Que «Leche LS Ultra Entera…» de hoy sea el mismo
producto que el del mes pasado.)
a) Solo: por código de barras o código interno; si es nuevo, se crea un producto nuevo sin
preguntarte nada. Los que parecen iguales se unen después, en Productos (P28).
b) En la revisión, para cada producto nuevo, te pregunta si es alguno que ya existe.
**→ a:** la revisión tiene que ser rápida (la vara es anotar a mano); b agrega preguntas en cada
ticket con productos nuevos, que al principio son todos.

---

## 05 · Compras

**P21. Compras sin ticket** (la feria, el almacén que no da ticket):
a) No se cargan.
b) Se cargan a mano solo con comercio, fecha, total y una categoría.
c) Como b, y si querés, con sus renglones.
**→ c**, con los renglones opcionales: si no, ese gasto no aparece en el mes y el total queda corto.

**P22. Corregir o borrar una compra ya confirmada:**
a) Se corrige cualquier dato en cualquier momento, y se guarda al cambiarlo, con «Deshacer».
b) Igual, y borrar una compra pide confirmación (no se recupera).
c) Igual, pero lo borrado va a una papelera por 30 días.
**→ b:** es lo que pide la constitución (confirmación solo para lo irrecuperable) y es más simple
que una papelera.

**P23. Descuentos:** en el ticket hay de dos tipos: por medio de pago («15 % Billeteras Virtuales»)
y por promoción («15 % en cortes de carne»). Algunos van en un renglón y otros podrían ser sobre la
compra entera (un cupón, «10 % los miércoles»).
a) Se guarda cada descuento con su nombre, su importe y su tipo (medio de pago o promoción), pegado
al ítem; el que es sobre la compra entera, aparte, y para los análisis por categoría o producto se
reparte en proporción al importe de cada ítem.
b) Solo el total ahorrado de la compra.
**→ a:** permite ver cuánto te ahorró Mercado Pago contra cuánto las promociones, y que el gasto por
producto sea lo que pagaste de verdad.

**P24. El medio de pago:**
a) Uno por compra, tal como figura (Mercado Pago, débito, crédito, efectivo).
b) Varios por compra, con su monto (parte en efectivo, parte con tarjeta).
c) Como b, y además qué tarjeta o banco, y las cuotas.
**→ b.** Las cuotas complican todo (el gasto del mes ya no es la compra del mes) y no hacen falta
para saber cuánto gastás en el supermercado.

---

## 06 · Comercios

**P25. ¿Qué es un comercio?**
a) La cadena: «Diarco», sin importar la sucursal.
b) Cada sucursal es un comercio distinto.
c) Dos niveles: la cadena y sus sucursales; los análisis van por cadena y se puede abrir por
sucursal.
**→ c.** El precio suele ser el mismo en toda la cadena, pero a veces importa la sucursal (Diarco
Barrio contra Diarco mayorista). Ojo: Diarco Barrio y Diarco mayorista tienen el mismo CUIT, así que
el CUIT reconoce la empresa, no la sucursal; la sucursal sale de la dirección o del nombre impreso
(«383-San Martin 546»). Un comercio nuevo se crea solo al confirmar su primer ticket, con un nombre
que podés cambiar.

---

## 07 · Productos

**P26. ¿Qué es «el mismo producto»?** (Lo más importante de esta tanda: decide qué se puede
comparar.)
a) El mismo código de barras es el mismo producto, en cualquier comercio. Los que no tienen código
de barras (carne, fiambre, verdura por peso, el código 17637 del bife) son el mismo producto dentro
de cada comercio por su código interno, y entre comercios se unen a mano.
b) Lo decide la descripción, en cada comercio.
c) Todo se une a mano.
**→ a:** el código de barras es único en todo el país, mientras que la descripción cambia de un
comercio a otro («Leche LS Ultra Entera Fortificada c/ vitaminas 3 Sachet 1L» en Diarco puede ser
«LECHE SERENIS. ENT. 1L» en Coto). El código interno solo vale dentro de su comercio.

**P27. ¿Querés un nivel más general para comparar entre marcas?** Por ejemplo, «Leche entera 1 L»
juntando La Serenísima, Sancor y la marca propia, para ver cuánto pagás de leche aunque cambies de
marca, o cuál conviene.
a) No: alcanza con el producto (P26) y la categoría (P31).
b) Sí: cada producto puede pertenecer a un «genérico», que se arma a mano o con una propuesta de la
IA.
**→ a para la versión 1,** con categorías finas (por ejemplo, «Leche» dentro de «Lácteos») que dan
casi lo mismo sin un nivel más. Si después extrañás comparar marcas, se agrega. Contame si para vos
esto es central.

**P28. Unir y separar productos a mano:** una pantalla en Productos que muestra los que parecen
iguales (por descripción parecida, en distintos comercios) y los unís con un toque; también separar
uno que se unió mal. ¿Te sirve así? **→ sí:** es la única forma de juntar la carne o los productos
sin código de barras entre comercios.

**P29. El nombre del producto:** la descripción del ticket viene abreviada y cambia entre comercios.
a) Se usa la del primer ticket, y la podés cambiar.
b) Al leer, la IA propone un nombre limpio (marca, tipo y contenido: «La Serenísima leche entera
ultra 1 L»), que podés cambiar; la descripción original se guarda igual en el ítem.
**→ b:** viene en la misma lectura, casi sin costo extra, y hace que el historial se lea bien. No
contradice «nada se inventa»: el original queda en el ítem y el nombre limpio es solo una propuesta
que se muestra como tal.

**P30. Contenido y precio por kilo o por litro:** ¿se guarda el contenido del envase (800 g, 2,25 L,
6 rollos × 80 m) para comparar «$ por litro» entre tamaños y comercios?
a) No.
b) Sí: la IA lo saca de la descripción y se puede corregir; los productos por peso ya vienen por kg.
**→ b:** sin eso, una Coca de 1,5 L y una de 2,25 L no se pueden comparar, y la «inflación» de un
producto que achicó su envase no se ve.

---

## 08 · Categorías

**P31. ¿Cómo son las categorías?**
a) Una lista que te propongo (Almacén, Bebidas, Carnes, Lácteos, Frutas y verduras, Panadería,
Limpieza, Higiene personal, Mascotas, Farmacia, Otros), que podés cambiar.
b) Las armás vos desde cero.
c) Como a, en dos niveles (Lácteos → Leche, Yogur, Quesos).
**→ c:** dos niveles dan análisis gruesos («¿cuánto en Lácteos?») y finos («¿cuánto en Leche?») sin
tener que armar todo a mano. ¿Cambiarías algo de la lista?

**P32. ¿Quién pone la categoría?**
a) La categoría es del producto: la primera vez que aparece, la IA propone una (en la misma lectura)
y vos la corregís si hace falta; de ahí en más, ese producto siempre va en esa categoría. Si la
cambiás, cambia para todas sus compras, también las viejas.
b) La categoría es de cada ítem, y la elegís en cada ticket.
**→ a:** la b te obligaría a categorizar en cada compra y daría análisis inconsistentes.

**P33. ¿Un producto puede estar en más de una categoría o llevar etiquetas** («para el perro»,
«para la oficina», «saludable»)? **→ no en la versión 1:** complica los totales (un mismo peso
contado dos veces). Si lo necesitás, contame para qué.

---

## 09 · Análisis

**P34. ¿Qué análisis querés ver?** Marcá los que te importan y ordená los 5 primeros:
1. Cuánto gasté este mes, y contra los meses anteriores.
2. Gasto por categoría en el mes.
3. Gasto por comercio.
4. Los productos en que más gasto, y los que más veces compro.
5. Cómo subió el precio de un producto a lo largo del tiempo.
6. El mismo producto en distintos comercios: dónde está más barato.
7. Cuánto ahorré por descuentos, separado por medio de pago y por promoción.
8. Mi inflación personal: cuánto subió lo que compro yo, mes a mes.
9. Cada cuánto compro un producto (y cuándo «debería» volver a comprarlo).
10. El gasto promedio por compra y por semana.
11. Gasto por medio de pago.
12. Algo que no está en la lista (contame).
**→ 1, 2, 3, 5 y 7** para empezar; el 8 lo recomiendo mucho en Argentina, pero depende de P36.

**P35. ¿Qué es «el mes»?**
a) El mes calendario, por la fecha de la compra.
b) Un período tuyo (por ejemplo, del 5 al 4, por el cobro del sueldo).
**→ a:** es lo que espera cualquiera y lo que se compara con la inflación oficial. La b solo si te
organizás así.

**P36. Montos en pesos de cada momento o ajustados por inflación:** con la inflación, «gasté más que
hace un año» casi siempre es cierto y no dice nada.
a) Siempre en pesos de cada momento.
b) Además, «en pesos de hoy», ajustando con el índice de precios oficial (INDEC), que habría que
traer de afuera todos los meses.
c) Además, tu inflación personal, calculada solo con tus propios productos (los que compraste en los
dos meses que se comparan).
**→ a + c:** la c sale de tus datos, sin depender de nadie; la b agrega una fuente externa que hay
que mantener. Si querés las dos, también se puede.

**P37. ¿Qué cuenta como «gasto»?**
a) Lo que pagaste: el importe menos los descuentos, con IVA.
b) El importe antes de los descuentos.
Y para «cómo subió el precio de un producto» (P34.5):
c) El precio unitario del ticket, antes de los descuentos.
d) El precio que pagaste después de los descuentos.
**→ a y c.** El gasto es lo que salió de tu bolsillo. El precio de un producto se compara antes de
los descuentos, porque el 15 % de Mercado Pago depende de cómo pagaste ese día, no del producto; el
ahorro ya se ve aparte (P34.7).

---

## 10 · Presupuesto y alertas

**P38. ¿Querés presupuesto o avisos?**
a) No.
b) Un tope de gasto mensual, con un aviso en la aplicación al llegar al 80 % y al 100 %.
c) Como b, con un tope por categoría.
d) Avisos de precio en la revisión del ticket: «el bife subió 12 % desde la última vez», «en Coto lo
pagaste 8 % menos».
**→ d para la versión 1:** sale de los datos que ya hay, aparece justo cuando estás mirando el
ticket y no necesita notificaciones (que van en contra de «oculta, no pide nada»). Topes, solo si de
verdad querés ajustar el gasto: un tope que nadie mira no sirve.

---

## 01 · Entrar

**P39. ¿Cómo entrás?**
a) Con una contraseña.
b) Con la huella o la cara del celular (una «llave de acceso»), con una contraseña de respaldo para
la computadora o si cambiás de celular.
c) Con tu cuenta de Google.
**→ b:** en el celular es un toque, no hay contraseña que robar, y el respaldo evita quedarte
afuera. La c depende de que Google ande y te ata a esa cuenta.

**P40. ¿Cuánto dura la sesión?**
a) Se pide entrar cada vez que se abre.
b) Queda abierta en ese dispositivo hasta que salgas, o hasta 90 días sin usarla.
**→ b:** con una aplicación que abrís al pagar en la caja, entrar cada vez va en contra de la vara de
anotar a mano. El celular ya tiene su propio bloqueo.

---

## 11 · Configuración

**P41. ¿Qué querés ver del gasto en la IA, y con qué tope?**
a) Lo que costó cada lectura y el total del mes, en dólares (así cobra Anthropic) y su equivalente
aproximado en pesos.
b) Como a, más un tope mensual: al llegarlo, la aplicación te avisa y te pide confirmar cada lectura
nueva.
c) Como a, más un tope que corta la lectura del todo.
**→ b:** te protege de un error que dispare el gasto sin dejarte sin cargar tickets. ¿Qué tope
pondrías? (Leer un ticket con IA cuesta del orden de centavos de dólar; con 50 tickets por mes, unos
pocos dólares.)

**P42. Elegir el lector y su clave:**
a) El lector (IA u OCR) se elige en la aplicación, en Configuración; la clave de la IA se carga una
vez en el servidor y nunca se ve ni viaja al celular.
b) También la clave se carga y se cambia desde la aplicación.
**→ a:** la clave es lo único que, si se filtra, cuesta plata; cuanto menos se mueva, mejor. En la
versión 1 hay un solo lector, así que la elección aparece recién en la versión 2.

---

## 12 · Copias y exportación

**P43. Llevarte los datos:**
a) Un botón que baja una planilla (compras e ítems, con comercio, producto y categoría) para abrir
en Excel o Google Sheets.
b) Además, un archivo completo con las fotos, que sirve para recuperar todo en otra instalación.
c) Además, que se te mande solo una copia periódica (por ejemplo, semanal a tu Google Drive).
**→ a + b.** Las copias automáticas para no perder datos las hace el sistema igual (lo resuelve el
arquitecto); la c tiene sentido si querés tener vos una copia fuera del servidor sin acordarte. ¿La
querés?

---

## 13 · Comparar lectores (versión 2)

**P44. ¿Cómo se comparan?**
a) Con un juego de tickets de prueba: fotos tuyas elegidas, con lo que debería leerse de cada una
(lo armamos a partir de tickets ya revisados), que se leen con los dos lectores y se comparan
aciertos, tiempo y costo.
b) Además, en el uso diario: un ticket puntual se puede leer con los dos y ver cuál acertó.
**→ a**, y b como opción. Para la a hacen falta las fotos originales (P14). Una advertencia sobre la
versión 2: un OCR devuelve texto, no la compra armada; para que sea comparable hay que escribir, para
cada formato de ticket, la parte que entiende ese texto (qué renglón es un ítem, cuál un descuento).
Funciona bien con pocos comercios de formato fijo y mal con muchos. Lo sabremos con la comparación,
pero conviene esperar que la IA gane en aciertos y el OCR en costo.

---

## Para la tanda siguiente

Lo que depende de estas respuestas y pregunto después: los textos y el orden de cada pantalla; la
búsqueda en compras y productos; qué muestra el estado vacío de cada pantalla; los errores de
lectura uno por uno (sin crédito en la IA, la IA no responde, la foto pesa demasiado); qué pasa con
una compra en otra moneda; corregir una compra cuando el producto ya se unió con otro; los detalles
del juego de tickets de prueba; el detalle de la exportación (columnas, formato de fechas e
importes) y cómo se recupera desde una copia.
