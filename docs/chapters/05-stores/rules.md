# 05 · Comercios: reglas

Los comercios donde Carlos compra y sus sucursales. Entra cualquier compra con ticket, no solo de
supermercados: un mayorista, el autoservicio del barrio, una farmacia, una compra online.

**Lo que no está acá, y por qué:**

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
- **R1.4** **Un ticket sin CUIT** (un comprobante que no es fiscal) pasa por revisión (02 · R3.5) y
  ahí se elige su comercio de la lista o se crea uno nuevo, sin CUIT, con el nombre que se escriba.
  Un ticket posterior sin CUIT con el mismo nombre leído va al mismo comercio.
- **R1.5** **Un comercio sin compras deja de existir** (por ejemplo, el que se creó con un CUIT mal
  leído, después de corregir la compra).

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
  (00 · R3.6).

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
