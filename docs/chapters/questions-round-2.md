# Preguntas para Carlos: tanda 2

Archivo de trabajo del análisis (etapa 1). Cuando Carlos contesta, cada respuesta pasa al capítulo
que toca y este archivo se borra. Lo ya contestado está en el `summary.md` de cada capítulo.

Carlos: estas son menos, y varias cierran cosas que quedaron cruzadas entre sí; en esas te muestro el
choque y una salida. Igual que antes: opciones, mi recomendación (**→**) y el porqué; contestá
«P5: b» o con tus palabras. Con tus respuestas saqué las categorías, el presupuesto y la carga a
mano, y los capítulos quedaron renumerados (son 11).

Para las cuentas sigo usando el ticket de Diarco Barrio del 06/12/2026.

---

## General

**P1. ¿Qué es «súper»?** Dijiste que solo entran tickets de supermercado. ¿Cuáles de estos cuentan?
a) Las cadenas de supermercados (Coto, Carrefour, Día, Jumbo).
b) También los mayoristas (Diarco, Vital, Maxiconsumo).
c) También el autoservicio del barrio («el chino») y el almacén, si dan ticket con renglones.
d) También la compra online de un súper (llega por mail, P7).
**→ a + b + c + d.** Para la aplicación son todos iguales: un ticket con renglones de comida y cosas
de la casa. Lo que deja afuera «solo súper» es la farmacia, la ropa, la nafta. Si la verdulería o la
carnicería te dan ticket, ¿entran también?

**P2. ¿Qué se ve al abrir la aplicación?** (Después de entrar.)
a) La cámara, lista para sacarle la foto a un ticket.
b) Un botón grande «Cargar ticket» y, debajo, cuánto llevás gastado en el mes.
**→ b.** Casi siempre la vas a abrir para cargar, y el botón queda a un toque; pero si la abrís para
ver cuánto gastaste, la cámara de entrada molesta.

---

## 02 · Lector de tickets

**P3. El medio de pago.** En P24 me dejaste elegir. Propongo **no guardarlo:** no está entre lo que
te interesa, no hay análisis que lo use y el descuento ya dice de dónde sale («15 % Billeteras
Virtuales»). ¿De acuerdo? **→ sí.**

**P4. La tolerancia de $ 100: ¿fija o la podés cambiar?** Un ticket cierra si los ítems menos los
descuentos dan el total con hasta $ 100 de diferencia. Ojo: con ese margen, un dígito mal leído en un
renglón barato ($ 45 leído como $ 15) pasaría el control del total. Lo atrapa el control de cada
renglón (cantidad × precio unitario = importe), que sigue siendo exacto salvo el redondeo de
centavos.
a) Fija en $ 100.
b) Un ajuste en Configuración, que arranca en $ 100 y podés cambiar.
**→ b.** Con la inflación, $ 100 hoy no son $ 100 dentro de un año; y si ves que se cuelan errores,
lo bajás sin tocar nada más.

**P5. El QR manda.** Cuando el QR del ticket se lee, trae la fecha, el número de comprobante y el
total sin errores de lectura.
a) Si el QR y lo leído no coinciden, vale el QR y el ticket pasa por revisión.
b) Si no coinciden, solo pasa por revisión, sin elegir.
**→ a.** El QR es el dato fiscal tal cual; la IA puede leer mal un número arrugado.

**P6. Si la lectura falla** porque la IA no responde, no queda saldo en la cuenta o se corta la
conexión a mitad:
a) Se avisa y la foto se descarta: hay que sacarla de nuevo.
b) Se avisa y la foto queda en el celular con «Reintentar», hasta que se lea o la descartes.
**→ b.** Volver a fotografiar un ticket largo en varias partes es lo más molesto de todo, y la foto
igual se borra apenas se lee.

---

## 03 · Cargar un ticket

**P7. Los tickets por mail.** El cómo técnico lo resuelve el arquitecto; necesito saber:
- **Cómo llegan:**
  a) Los reenviás a una dirección propia de Supermercado.
  b) Supermercado lee tu casilla de Gmail y busca los tickets.
  **→ a.** Con b la aplicación tendría acceso a todo tu correo, y eso va contra «los datos solo
  salen hacia el lector».
- **En qué forma vienen:** ¿PDF adjunto, imagen adjunta, el ticket escrito en el cuerpo del mail?
  **→ aceptar las tres;** se leen con el mismo lector que las fotos. ¿Cuáles te llegan hoy?
- **De qué comercios** te llegan, y si tenés uno a mano para sumarlo a los tickets de prueba.
- **Un mail de un remitente desconocido:** **→** se descarta sin leerlo (no se paga la lectura):
  solo se aceptan los que reenviás vos desde tu dirección. Un mail tuyo que no es un ticket se
  intenta leer y aparece en la aplicación como lectura fallida.
- **Se trata igual que una foto:** si cierra se guarda solo; si no, queda «para revisar» y lo ves la
  próxima vez que abras la aplicación (no hay notificaciones). La fecha es la del ticket, no la del
  mail; queda la misma copia chica (una por página). **→ sí,** así hay una sola regla.

**P8. El ticket que cierra se guarda solo:** ¿con qué aviso?
a) Un aviso corto: «Guardada: Diarco Barrio · 06/12 · $ 77.082,15 · 6 productos», con «Ver» por si
querés mirarla.
b) Nada: aparece en la lista de compras.
**→ a.** Una fecha mal leída (06/12 leído como 08/12, o 2025) cierra igual y manda la compra a otro
mes; el aviso te deja verla de un vistazo sin frenarte. Esto, además, cambia la constitución (II),
que hoy dice que se mira, se corrige y se confirma siempre; la ajustamos con tu aprobación.

**P9. Un ticket en varias fotos** (las que hagan falta):
a) Después de cada foto: «Sacar otra parte» o «Leer». Se leen todas juntas, en orden, y el lector
cuida que el pedazo repetido entre dos fotos no se cuente dos veces.
b) Se elige antes cuántas fotos son.
**→ a.** No hace falta saberlo de antemano. Cada foto de más cuesta un poco más de lectura.

**P10. Un ticket repetido** («se avisa y elegís si se reemplaza o no»):
- «Reemplazar»: se borra la compra anterior (con sus correcciones, si les hiciste) y queda la nueva.
- «No reemplazar»: se descarta la nueva y no se guarda nada.
Si el QR se lee, se avisa antes de mandarla a leer, y no se paga la lectura. ¿Así? **→ sí.**

**P11. La copia chica del ticket.** Se guarda una copia en blanco y negro, apenas legible, como
respaldo. Te propongo, punto por punto:
- **Cuánto dura:** mientras exista la compra; se borra con ella. **→** así no hay nada más que
  decidir.
- **Dónde se ve:** en el detalle de la compra, «Ver ticket», a pantalla completa y con zoom. **→** es
  donde se mira un dato dudoso.
- **Si va en la exportación:** no; la planilla va sola. **→** la planilla es para mirar o hacer
  cuentas, y las imágenes la harían pesada.
- **Si el ticket se reemplaza por un repetido (P10):** se reemplaza también la copia. **→** la copia
  es de la compra que queda.
- **Un ticket en varias fotos:** una copia por foto, en orden. **→** es más simple que unirlas, y se
  ven igual una debajo de la otra.
¿De acuerdo con todo, o cambiás algo?

---

## 04 · Compras

**P12. La lista de compras.**
a) Por mes, la más nueva arriba; cada compra con comercio y sucursal, fecha, total y la marca «no
cierra» si la tiene. Sin buscador: con 10 por mes se encuentran a ojo.
b) Como a, con un buscador por producto («¿cuándo compré cacao?»).
**→ a.** Con 10 tickets por mes el buscador sobra al principio; se agrega si lo extrañás.

**P13. Corregir una compra ya guardada:** en su detalle se puede cambiar la fecha, la sucursal y cada
renglón (descripción, cantidad, precio, descuentos), y agregar o quitar renglones; se guarda al
cambiarlo, con «Deshacer». Al corregir se vuelve a controlar si cierra. Borrar la compra pide
confirmación. Con la copia chica a mano (P11). ¿Así? **→ sí.**

---

## 05 · Comercios

**P14. ¿«Diarco Barrio» y «Diarco» son el mismo comercio?** Elegiste cadena con sucursal. Los dos
tienen el mismo CUIT y el mismo dueño, pero son formatos distintos (barrio y mayorista).
a) Por el CUIT: un solo comercio, «Diarco», con todas sus sucursales.
b) Por el nombre del ticket: «Diarco Barrio» y «Diarco» son dos comercios.
**→ b.** Es como los pensás vos y como figuran en el ticket. Un comercio nuevo se crea solo con el
nombre leído, que podés cambiar, y si quedan dos que son el mismo («DIARCO BARRIO» y «Diarco
Barrio»), se unen a mano. ¿Y la sucursal: alcanza con su número y dirección («383 · San Martín 546»)?

---

## 06 · Productos

**P15. ¿Qué es «el mismo producto» entre tickets?** En P20 dijiste «solo por código» y en P26,
«código y descripción». Para juntar dos renglones del mismo ticket ya quedó: tienen que coincidir
código, descripción y precio. Entre tickets distintos, ¿cuál es?
a) Mismo código de barras = mismo producto, aunque la descripción cambie de un comercio a otro. Los
que no tienen código de barras se reconocen, dentro del mismo comercio, por su código interno (el
17637 del bife); y si tampoco tienen código, por la descripción.
b) Tienen que coincidir el código **y** la descripción: si Diarco y Coto describen distinto la misma
leche, son dos productos.
**→ a.** La descripción cambia entre comercios, y a veces en el mismo comercio de un mes a otro; con
b la misma leche se partiría en varios productos y la inflación personal no la vería.

**P16. Los productos sin código de barras entre comercios** (el bife de chorizo de Diarco y el de
Coto tienen códigos internos distintos):
a) Se unen a mano, en la pantalla de Productos, que sugiere los de descripción parecida.
b) No se unen: cada uno es de su comercio.
**→ a.** Sin unirlos, la carne, el fiambre y la verdura (lo que más sube) quedan fuera de la
inflación personal cada vez que cambiás de comercio.

**P17. El nombre limpio y el precio por kilo o por litro: ¿para qué?** Dijiste que sí a los dos, pero
los análisis que pediste (el gasto del mes y la inflación personal) no los muestran.
- **El nombre limpio** sirve igual: las listas de Compras y Productos se leen mucho mejor, y ayuda a
  encontrar los productos para unir (P16). **→ dejarlo.**
- **El contenido del envase y el precio por kilo o litro** solo sirven para comparar envases
  distintos (la Coca de 1,5 L y la de 2,25 L), y como dijiste que no a agrupar productos, esos son
  productos distintos que no se comparan. Los productos por peso ya vienen por kilo. **→ sacarlo,**
  salvo que quieras ver la evolución de un producto (P21) y comparar envases ahí.

**P18. La pantalla de Productos.** Hace falta para unir, separar y cambiar el nombre. Propongo: la
lista con un buscador por palabras, y cada producto con su nombre, sus comercios, el último precio
pagado y cuántas veces lo compraste; al abrirlo, sus compras. ¿Así? **→ sí.**

---

## 07 · Análisis

**P19. El gasto del mes contra los meses anteriores.**
a) Los últimos 12 meses, uno al lado del otro, con el mes en curso marcado «en curso».
b) Como a, y además «a esta altura del mes pasado llevabas $ X», para comparar el mes en curso sin
esperar a que termine.
**→ b.** A mitad de mes, comparar con el mes pasado entero siempre da que gastaste menos, y no dice
nada. Cada número abre la lista de compras de ese mes.

**P20. Cómo se calcula la inflación personal.** Es cuánto subió lo que comprás vos.
a) Para cada producto comprado en los dos meses que se comparan, cuánto subió su precio, y el
promedio pesado por lo que gastaste en cada uno (si la carne es la mitad de tu gasto, pesa la mitad).
b) Lo mismo, pero sin pesar: todos los productos valen igual.
**→ a**, con el precio antes de los descuentos, mes contra mes anterior y acumulada en los últimos 12
meses. Al lado se muestra con qué parte de tu gasto se calculó («con productos que suman el 55 % de
lo que gastaste»): con 10 tickets por mes muchos productos no se repiten todos los meses, y el
número tiene que decir cuánto vale. ¿Querés compararla con la inflación oficial del INDEC? (Hay que
traerla de afuera cada mes; recomiendo que no.)

**P21. La evolución del precio de un producto.** Para la inflación personal ya hay que tener el
precio de cada producto mes a mes, así que mostrarlo casi no cuesta: en el detalle del producto,
cómo fue cambiando su precio y en qué comercio lo compraste cada vez.
a) No, solo el gasto del mes y la inflación personal.
b) Sí, en el detalle del producto.
**→ b.** Sale casi gratis y explica la inflación personal («subió 9 %… ¿por qué?»: por la carne).
Cada número de la inflación abre los productos que la explican.

---

## 01 · Entrar

**P22. Huella y Google.** Entrás con la huella o con tu cuenta de Google; si perdés el celular,
entrás con Google y habilitás la huella en el nuevo.
- **La cuenta de Google aceptada** es una sola, la tuya, fijada en el servidor (no se elige desde la
  aplicación). ¿Cuál es? **→** así nadie más entra aunque tenga Google.
- **En la computadora,** que no tiene huella: **→** solo con Google. ¿De acuerdo?

**P23. «Entrar cada vez»:** ¿cuándo es «cada vez»?
a) Cada vez que se abre, aunque la hayas dejado hace un minuto.
b) Al abrirla, y si estuvo más de 5 minutos en segundo plano.
**→ b.** Con a, si salís a mirar algo en otra aplicación en medio de una carga, te pide entrar otra
vez.

---

## 08 · Configuración

**P24. El gasto en la IA:** el costo de cada lectura y el total del mes, ¿en qué moneda?
a) Solo en dólares, como cobra Anthropic.
b) En dólares y en pesos.
**→ a.** Para pasarlo a pesos hay que elegir una cotización y traerla de afuera todos los días; con
unos pocos dólares por mes no vale la pena.

---

## 09 · Exportar

**P25. La planilla.**
a) Un archivo de Excel con dos hojas: «Compras» (un renglón por compra: fecha, comercio, sucursal,
total, ahorro) e «Ítems» (un renglón por ítem: fecha, comercio, sucursal, producto, descripción del
ticket, código, cantidad, precio unitario, importe, descuentos y lo pagado).
b) Un archivo de texto separado por comas, de una sola hoja (ítems).
**→ a.** El de texto separado por comas se abre mal en Excel con los decimales con coma; el de Excel
abre bien en Excel y en Google Sheets. Es todo lo que hay guardado, salvo las copias chicas de los
tickets.

---

## 10 · Comparar lectores (versión 2)

**P26. Los tickets de prueba.** Como la aplicación no guarda las fotos originales, el juego de
prueba crece solo con las fotos que mandes aparte (ya está el de Diarco). Para que la comparación
diga algo, propongo unos 10: uno o dos de cada comercio donde comprás, y un par «difíciles»
(arrugado, con poca luz, largo en varias fotos, uno de mail). ¿Me los vas mandando a medida que
compres? **→ sí,** y de cada uno anotamos lo que debería leerse a partir de la compra ya guardada y
corregida.
