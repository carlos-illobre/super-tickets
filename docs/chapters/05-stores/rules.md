# 05 · Comercios: reglas

Los comercios donde Carlos compra y sus sucursales. Entra cualquier compra con ticket, no solo de
supermercados: un mayorista, el autoservicio del barrio, una farmacia, una compra online.

**Lo que no está acá, y por qué:**

- **El gasto de Jumbo, Disco y Vea no se separa por cadena:** son un solo comercio por su CUIT
  (R1.1); cada compra muestra su cadena (R1.7), pero si algún día se suma el gasto por comercio, el
  de las tres sale junto.
- **No se unen comercios a mano:** el CUIT ya junta todas las sucursales y formatos de una misma
  empresa (R1.1).
- **No se dan de alta comercios a mano,** salvo uno sin CUIT al revisar un ticket (R1.4): se crean
  solos con su primera compra.

## 1. El comercio

- **R1.1** **Un comercio es una empresa, reconocida por su CUIT:** todas sus sucursales y sus formatos
  son el mismo comercio. Diarco y Diarco Barrio tienen el mismo CUIT y son un solo comercio.
- **R1.2** **Se crea solo** al guardar su primera compra, con el nombre comercial leído del ticket (el
  del encabezado, no la razón social): con el ticket de Diarco Barrio, «Diarco Barrio», no
  «Autoservicio Mayorista Diarco S.A.».
- **R1.3** **Se le puede cambiar el nombre** (por ejemplo, a «Diarco»), con «Deshacer». Ningún ticket
  nuevo se lo vuelve a cambiar.
- **R1.4** **Un ticket sin CUIT** (un comprobante que no es fiscal) pasa por revisión (03 · R4.1) y
  ahí se elige su comercio de la lista o se crea uno nuevo, sin CUIT, con el nombre que se escriba.
  Un ticket posterior sin CUIT con el mismo nombre leído (sin distinguir mayúsculas, acentos ni
  espacios de más) va al mismo comercio sin pasar por revisión por eso.
- **R1.5** **Un comercio sin compras deja de existir** (por ejemplo, el que se creó con un CUIT mal
  leído, después de corregir la compra).

- **R1.6** **Carrefour, Disco y Diarco se muestran con su logo:** la aplicación trae solo esos tres
  y los reconoce por el CUIT y por la cadena impresa en el ticket (Diarco, también Diarco Barrio).
  Todos los demás (Coto, el chino del barrio, la verdulería, uno sin CUIT) se muestran con un círculo
  de color con su inicial, siempre del mismo color para la misma cadena. Cambiarle el nombre a un
  comercio no le cambia el logo. Vale en las listas de Compras y de Comercios, en el detalle de la
  compra y del comercio, en el aviso de guardado (03 · R2.3) y en el repetido (03 · R5.3).
- **R1.7** **Cada compra muestra la cadena impresa en su ticket,** aunque su comercio sea uno solo por
  el CUIT (R1.1). Jumbo, Disco y Vea son de la misma empresa (CUIT 30-70877296-4) y son un solo
  comercio, pero una compra en Jumbo dice «Jumbo», con su inicial; una en Disco dice «Disco», con el
  logo de Disco; una en Vea dice «Vea», con su inicial. Cambiarle el nombre al comercio (R1.3) cambia
  cómo se muestran las compras de la cadena que le dio ese nombre (R1.2); las de las otras cadenas
  siguen con el suyo. En Comercios, el comercio muestra sus cadenas debajo de su nombre.

## 2. La sucursal

- **R2.1** **La sucursal es el local donde se compró,** con su número si el ticket lo trae y su
  dirección: «383 · Av. San Martín 546». No es la dirección fiscal de la empresa.
- **R2.2** **Se crea sola** con la primera compra en ese local. Una compra posterior va a la misma
  sucursal si coincide el número o, sin número, la dirección (sin distinguir mayúsculas, acentos,
  abreviaturas como «Av.» ni espacios de más).
- **R2.3** **Si el ticket no dice el local,** la compra queda «sin sucursal».
- **R2.4** **Se le puede cambiar el nombre** a una sucursal, con «Deshacer».
- **R2.5** **Dos sucursales del mismo comercio que son el mismo local** (la dirección se leyó distinto)
  se unen: sus compras pasan a una sola. Pide confirmación, porque no se puede separar después
  (00 · R3.6). Antes de confirmar se elige cuál de los dos nombres queda, y se dice la consecuencia:
  «Las 7 compras quedan en una sola sucursal. No se pierde ninguna compra». Desde entonces, la
  sucursal reconoce los números y las direcciones de las dos, igual que al unir productos
  (06 · R3.4).
- **R2.6** **Una sucursal sin compras deja de existir,** igual que un comercio (R1.5).

## Escenarios

- **E01** **Dado** que no hay compras de Diarco, **cuando** se guarda el ticket de Diarco Barrio,
  **entonces** se crea el comercio «Diarco Barrio» con el CUIT 30-60737179-9 y la sucursal «383 · Av.
  San Martín 546».
- **E02** **Dado** el comercio de E01, **cuando** se guarda un ticket de un Diarco mayorista con el
  mismo CUIT, **entonces** va al mismo comercio, con su sucursal.
- **E03** **Dado** el comercio «Diarco Barrio», **cuando** Carlos le pone «Diarco», **entonces** todas
  sus compras dicen «Diarco» y aparece «Deshacer».
- **E04** **Dado** un comercio renombrado a «Diarco», **cuando** llega otro ticket que dice «Diarco
  Barrio», **entonces** el comercio sigue llamándose «Diarco».
- **E05** **Dado** un ticket con la dirección «AV SAN MARTIN 546» y la sucursal «Av. San Martín 546»
  ya creada, sin número en el ticket, **cuando** se guarda, **entonces** va a esa sucursal.
- **E06** **Dado** un comprobante sin CUIT de «Almacén Don José», **cuando** se revisa, **entonces** se
  elige un comercio de la lista o se crea «Almacén Don José» sin CUIT.
- **E07** **Dado** un ticket que no dice el local, **cuando** se guarda, **entonces** la compra queda
  «sin sucursal».
- **E08** **Dado** dos sucursales de Diarco que son el mismo local, **cuando** Carlos une una con la
  otra y confirma, **entonces** queda una sola con las compras de las dos.
- **E09** **Dado** un comercio creado por un CUIT mal leído, **cuando** Carlos corrige el comercio de
  su única compra, **entonces** ese comercio deja de aparecer.
- **E10** **Dado** el comercio renombrado a «Diarco» con una sola compra, **cuando** Carlos borra esa
  compra (04 · R5), **entonces** el comercio y su sucursal dejan de aparecer; si después se guarda
  otro ticket de Diarco Barrio, el comercio se crea de nuevo como «Diarco Barrio».
- **E11** **Dado** el comercio sin CUIT «Almacén Don José» creado en una revisión, **cuando** llega
  otro comprobante sin CUIT que dice «ALMACEN DON JOSE» y cierra, **entonces** se guarda solo en ese
  comercio.
- **E12** **Dado** las sucursales unidas de E08, **cuando** se guarda un ticket con cualquiera de las
  dos direcciones, **entonces** va a la sucursal que quedó.
- **E13** **Dado** dos sucursales de Diarco, **cuando** Carlos corrige la sucursal de la única compra
  de una de ellas, **entonces** esa sucursal deja de aparecer.
- **E14** **Dado** dos sucursales de Diarco con 4 y 3 compras, **cuando** Carlos elige unirlas,
  **entonces** antes de confirmar elige el nombre que queda y lee «Las 7 compras quedan en una sola
  sucursal. No se pierde ninguna compra».
- **E15** **Dado** un ticket de Carrefour, **cuando** se guarda, **entonces** su comercio se muestra con
  el logo de Carrefour en Compras, en Comercios y en el aviso de guardado.
- **E18** **Dado** un ticket de Coto, **cuando** se guarda, **entonces** su comercio se muestra con un
  círculo de color con la «C», no con un logo.
- **E16** **Dado** un ticket del «Autoservicio Lin», sin logo conocido, **cuando** se guarda,
  **entonces** el comercio se muestra con un círculo con la «A», y en todas las pantallas y compras
  tiene el mismo color.
- **E17** **Dado** el comercio de Diarco con su logo, **cuando** Carlos lo renombra «Mi mayorista»,
  **entonces** sigue con el logo de Diarco.
- **E19** **Dado** una compra en Disco, **cuando** se guarda, **entonces** dice «Disco» con el logo de
  Disco en Compras, en el detalle y en el aviso de guardado.
- **E20** **Dado** una compra en Jumbo, **cuando** se guarda, **entonces** dice «Jumbo» con un círculo
  con la «J», no con el logo de Disco.
- **E21** **Dado** las compras de E19 y E20, **cuando** Carlos abre Comercios, **entonces** hay un solo
  comercio, con el CUIT 30-70877296-4, sus dos compras y sus cadenas «Disco» y «Jumbo».
