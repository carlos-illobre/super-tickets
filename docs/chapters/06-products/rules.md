# 06 · Productos: reglas

Qué es «el mismo producto» entre compras, su nombre y su unidad, unir dos productos que son el mismo
dentro de un comercio, y la evolución de su precio.

**Lo que no está acá, y por qué:**

- **No hay categorías,** ni un nivel más general que junte marcas o envases («leche entera 1 L» de
  cualquier marca): Carlos no los necesita para lo que quiere ver.
- **Los productos sin código de barras no se unen entre comercios:** el bife de chorizo de Diarco y
  el de Coto son dos productos, porque cada comercio les pone su propio código interno. Por eso la
  carne, el fiambre y la verdura comprados en otro comercio no se comparan entre sí, y la inflación
  personal los cubre menos (07 · R2.1).
- **No se guarda el contenido del envase** ni el precio por litro: los envases distintos son productos
  distintos y no se comparan. Los productos por peso ya vienen por kilo (R2.2).
- **No se da de alta un producto a mano:** nace con su primera compra.

## 1. Qué es el mismo producto

- **R1.1** **Con código de barras,** el mismo código es el mismo producto, en cualquier comercio y
  aunque cambie la descripción. Un código de 12 dígitos y el mismo con un 0 adelante (13 dígitos) son
  el mismo código.
- **R1.2** **Sin código de barras, con código interno** (02 · R4.5), es el mismo producto si es del
  mismo comercio y tiene el mismo código interno.
- **R1.3** **Sin ningún código,** es el mismo producto si es del mismo comercio y tiene la misma
  descripción, sin distinguir mayúsculas, acentos ni espacios de más.
- **R1.4** **Cada ítem se une con su producto solo,** al guardar la compra, sin preguntar nada; si no
  hay ninguno, se crea uno nuevo.
- **R1.5** **Corregir el código o la descripción de un ítem,** o el comercio de su compra, lo vuelve a
  unir según R1.1 a R1.3 (04 · R4.3).
- **R1.6** **Dos productos que son el mismo dentro de un comercio** se unen a mano (R3).
- **R1.7** **Un producto sin compras deja de existir,** con el nombre que se le haya puesto y lo que
  se le haya unido; si se vuelve a comprar, nace de nuevo (R1.4).

## 2. El nombre y la unidad

- **R2.1** **El nombre** es el nombre limpio que propuso el lector en su primera compra (02 · R6.1).
  Se puede cambiar, con «Deshacer», y ninguna compra nueva lo vuelve a cambiar.
- **R2.2** **La unidad** es «un.» o «kg», según cómo se vendió en el ticket (02 · R4.4). El precio de
  un producto por kilo es el del kilo.

## 3. Unir dos productos

- **R3.1** **Se unen dos productos del mismo comercio sin código de barras,** cuando son el mismo y
  quedaron separados (el comercio le cambió el código interno, o la descripción a uno sin código).
- **R3.2** **No se unen productos con código de barras:** manda el código. Si un código se leyó mal,
  se corrige en el ítem (R1.5).
- **R3.3** **No se unen productos de comercios distintos** (ver «Lo que no está acá»).
- **R3.4** **Al unir,** las compras de los dos quedan en el producto desde el que se unió, con su
  nombre. Desde entonces, ese producto reconoce los códigos y las descripciones de los dos. La
  evolución del precio y la inflación personal se recalculan con las compras de los dos, también en
  los meses pasados. Pide confirmación, porque no se puede separar después (00 · R3.6).

## 4. La lista de productos

- **R4.1** **Se busca por palabras** en el nombre, la descripción y el código: en cualquier orden, sin
  acentos ni mayúsculas, y con palabras empezadas («lech ser» encuentra «Leche La Serenísima…»).
- **R4.2** **Sin nada escrito,** los productos van del comprado más recientemente al más viejo.
- **R4.3** **Cada producto muestra** su nombre, su comercio (o «varios comercios» si tiene código de
  barras y se compró en más de uno), el último precio unitario, antes de descuentos, por unidad
  o por kilo, y cuántas veces se compró.

## 5. La evolución del precio

- **R5.1** **El precio de un producto en una compra** es su precio unitario antes de los descuentos:
  el descuento depende de cómo se pagó ese día, no del producto.
- **R5.2** **El precio del mes** es la suma de sus importes del mes dividida la suma de sus cantidades
  (un promedio por lo comprado). Es el mismo que usa la inflación personal (07 · R2.2).
- **R5.3** **El detalle del producto muestra** el precio de cada mes en que se compró, de los últimos
  12, y cuánto cambió contra el mes anterior en que se compró y contra el primero de esos 12 meses:
  «+8,2 % contra noviembre · +41,0 % en 12 meses».
- **R5.4** **Debajo, cada compra:** la fecha, el comercio, la cantidad, el precio unitario y los
  descuentos; tocarla abre la compra (04 · pantalla 2).

## Escenarios

### El mismo producto

- **E01** **Dado** la leche 7790742348302 comprada en Diarco, **cuando** se guarda una compra de Coto
  con el mismo código y la descripción «LECHE SERENIS. ENT. 1L», **entonces** es el mismo producto.
- **E02** **Dado** un producto con el código 012345678905, **cuando** llega un ticket con
  0012345678905, **entonces** es el mismo producto.
- **E03** **Dado** el bife 17637 de Diarco, **cuando** se guarda otro ticket de Diarco con el 17637,
  **entonces** es el mismo producto.
- **E04** **Dado** el bife 17637 de Diarco, **cuando** se guarda un ticket de Coto con el código
  interno 17637, **entonces** es otro producto, de Coto.
- **E05** **Dado** «Tomate redondo x kg» sin código, comprado en la verdulería, **cuando** se guarda
  otro ticket de la verdulería con «TOMATE REDONDO X KG», **entonces** es el mismo producto.
- **E06** **Dado** un ítem nuevo sin producto que coincida, **cuando** se guarda la compra, **entonces**
  se crea un producto con el nombre limpio propuesto, sin preguntar.

### El nombre

- **E07** **Dado** la leche con el nombre propuesto, **cuando** Carlos lo cambia a «Leche entera
  Serenísima 1 L», **entonces** se ve así en todas sus compras y aparece «Deshacer».
- **E08** **Dado** el nombre cambiado, **cuando** llega otra compra de ese producto, **entonces** el
  nombre no cambia.

### Unir

- **E09** **Dado** «Pan francés x kg» de la panadería con el código 120 y el mismo pan con el código
  210 después de que la panadería lo cambió, **cuando** Carlos une uno con el otro y confirma,
  **entonces** queda un solo producto con las compras de los dos, y un ticket nuevo con el 120 o el
  210 va a ese producto.
- **E10** **Dado** un producto con código de barras, **cuando** Carlos lo abre, **entonces** no
  aparece «Unir con otro».
- **E11** **Dado** un producto sin código de barras de Diarco, **cuando** Carlos elige «Unir con
  otro», **entonces** solo puede elegir productos de Diarco sin código de barras.

### La lista y la evolución

- **E12** **Dado** la leche comprada en Diarco, **cuando** se busca «lech ser», **entonces** aparece.
- **E13** **Dado** la leche comprada 3 veces, la última a $ 2.597,87, **cuando** se mira la lista,
  **entonces** muestra «$ 2.597,87 / un. · 3 veces».
- **E14** **Dado** la leche a $ 2.400,00 en noviembre y $ 2.597,87 en diciembre, **cuando** se abre,
  **entonces** muestra «+8,2 % contra noviembre».
- **E15** **Dado** el bife en dos compras del mes, 1 kg a $ 25.000 y 2 kg a $ 26.000, **cuando** se
  mira el mes, **entonces** el precio del mes es $ 25.666,67 el kilo.
- **E16** **Dado** el cacao comprado con un 15 % de descuento por billetera virtual, **cuando** se mira
  su precio, **entonces** es $ 13.158,75, antes del descuento.
- **E17** **Dado** que no hay ninguna compra, **cuando** se abre Productos, **entonces** dice «Los
  productos aparecen solos cuando cargás un ticket».

### Lo que cruza capítulos

- **E18** **Dado** el pan de E09, comprado con el código 120 en noviembre a $ 2.000,00 el kilo y con
  el 210 en diciembre a $ 2.200,00, **cuando** Carlos los une, **entonces** la evolución del producto
  muestra los dos meses y «+10,0 % contra noviembre», y el pan entra en la inflación personal de
  diciembre (07 · R2.1).
- **E19** **Dado** la leche renombrada por Carlos y comprada una sola vez, **cuando** se borra esa
  compra y más adelante se guarda otra con el mismo código, **entonces** el producto nace de nuevo con
  el nombre limpio que proponga el lector, no con el que le había puesto Carlos.
- **E20** **Dado** un producto que nació de un código mal leído, con una sola compra, **cuando**
  Carlos corrige el código del ítem (04 · R4.3), **entonces** el ítem pasa al producto correcto y el
  que nació del error deja de aparecer.
