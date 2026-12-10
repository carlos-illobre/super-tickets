# ADR-013: Los tickets por mail

**Estado:** aceptado.

## Contexto

Carlos reenvía el mail de un ticket a una dirección de Super Tickets (03 · R3.1). Solo se aceptan los
que reenvía él desde su dirección, fijada en el servidor; los demás se descartan sin leerlos ni
pagar y sin avisar (R3.2). El campo From se puede falsificar: hace falta una prueba de que el mail
salió de verdad del servidor de correo de Carlos. Un mail tiene PDF, imágenes o el ticket en el texto
(R3.3), y entra al mismo camino que una foto (R3.4). Costo cero y sin abrir puertos nuevos en la VM
compartida (ADR-001).

## Opciones comparadas

| | **Un buzón gratuito propio, leído por IMAP** | Un servidor SMTP propio en la VM | Cloudflare Email Routing con un Email Worker |
|---|---|---|---|
| La dirección | Una cuenta de Gmail nueva, solo para esto (`super.tickets.<algo>@gmail.com`) | `tickets@super-tickets.duckdns.org` (sin registro MX: DuckDNS no los da; el correo cae a la dirección del dominio) | `tickets@<dominio de Carlos>` |
| Costo | Cero | Cero | El dominio, unos US$ 10 por año, salvo que Carlos ya tenga uno |
| Qué hay que abrir | Nada: el servidor se conecta hacia afuera | El puerto 25 de la VM hacia adentro, con su certificado; recibe a todos los robots de spam | Nada en la VM: el Worker le manda el mail al servidor por HTTPS, firmado |
| Verificar que es de Carlos | DKIM del mail, verificado por el servidor; Gmail además deja su resultado de SPF, DKIM y DMARC | DKIM, SPF y DMARC, verificados por el servidor | Cloudflare verifica SPF y DKIM; el servidor vuelve a verificar DKIM |
| Riesgo | Google podría dejar de dar contraseñas de aplicación para IMAP | Un servicio más expuesto a internet; Gmail podría no entregar a un dominio sin MX | Otro proveedor más |

## Decisión

**Un buzón de Gmail propio de Super Tickets, dedicado a esto, leído por IMAP**, con
`packages/mail-in`:

- **La conexión:** el servidor mantiene abierta una conexión IMAP a `imap.gmail.com` con IDLE (`imapflow`):
  Gmail avisa al instante cuando llega un mail, sin sondear. Se entra con una contraseña de aplicación
  de esa cuenta (la cuenta necesita la verificación en dos pasos), que se carga en
  Configuración, sellada en la base (ADR-018), o, si no, va en el `.env` (`MAILBOX_PASSWORD`). Si
  cambian los datos de la casilla, la conexión se corta y se abre otra con los nuevos, sin reiniciar. Si la conexión se corta, se reconecta con espera creciente; al conectar,
  procesa lo que haya llegado mientras tanto. **Antes de bajar un mail** mira su tamaño (`RFC822.SIZE`
  de IMAP): uno de más de 25 MB se borra sin bajarlo.
- **Verificar que lo mandó Carlos** (`mail-in`, con `mailauth`), sobre el mail crudo, sin leer nada
  más:
  1. Un solo remitente en `From`, igual a `OWNER_MAIL_ADDRESS` (sin distinguir mayúsculas).
  2. **Una firma DKIM válida** (verificada por el servidor con la llave pública del DNS del remitente)
     cuyo dominio (`d=`) es el del remitente o uno de sus padres: la alineación de DMARC. La firma
     tiene que cubrir `From` y `To`, y el cuerpo entero: una firma con `l=` (que firma solo los
     primeros bytes) no vale, porque deja agregarle partes a un mail firmado de verdad.
  3. **La dirección de tickets está en el `To` o el `Cc` firmados.** Así un mail viejo de Carlos,
     firmado pero mandado a otra persona, no se puede reenviar al buzón como si fuera suyo.
  4. La primera cabecera `Authentication-Results` de `mx.google.com` dice `dmarc=pass`: una segunda
     opinión, del que recibió el mail.
  5. No se procesó antes (su `Message-ID`, guardado 90 días).
  Si algo no se cumple, el mail se borra del buzón sin abrir sus partes, sin lectura, sin costo y
  sin aviso (03 · E11); la auditoría anota que se descartó, con el remitente y el motivo, sin el
  contenido, y con tope (como los pedidos rechazados de Ferrebress: los repetidos del mismo
  remitente se cuentan en una sola entrada por hora), así el spam no llena la auditoría.
- **Las partes** (`mailparser`), con topes: 25 MB el mail entero, 10 adjuntos, 20 MB cada PDF (lo
  que entra en un pedido a la IA, ADR-010), 50.000 caracteres el texto. Según 03 · R3.3: si hay
  algún PDF, cada PDF es un ticket y las imágenes no cuentan; si no hay PDF, cada imagen (JPEG, PNG,
  WebP) es un ticket; sin adjuntos, el ticket es el texto (el `text/plain`, o el HTML pasado a texto).
  Un mail reenviado trae el original dentro: se toman las partes del mail entero.
- **El mismo camino que una foto:** cada ticket del mail es un ticket en curso de origen «mail»
  (`receipt-upload`), con sus partes en el almacén, y se lee, se controla y se guarda igual (R3.4). La
  fecha de la compra es la del ticket (R3.5). El `Message-ID` se anota en la misma transacción que
  crea sus tickets en curso, así un corte a la mitad no lo procesa dos veces. Después, el mail se
  borra del buzón: **se mueve a la Papelera de Gmail** (la carpeta marcada `\Trash` por IMAP, que en una cuenta en inglés es `[Gmail]/Trash` y en castellano
  `[Gmail]/Papelera`: se busca por la marca, no por el nombre), que Gmail vacía sola a los
  30 días; borrarlo de la bandeja de entrada por IMAP, en Gmail, solo lo archiva y quedaría para
  siempre en «Todos los mensajes». Lo mismo con los descartados.
- **La dirección** y la de Carlos se cargan en Configuración con los demás datos de la casilla
  (08 · R7; ADR-018), o vienen del `.env` (`RECEIPTS_ADDRESS`, `OWNER_MAIL_ADDRESS`); la de los tickets
  se muestra en Configuración (08 · R5.1).

## Opciones descartadas

- **El servidor SMTP propio:** abrir el puerto 25 en una VM compartida, administrar su certificado y
  recibir spam, para lo mismo que da un buzón gratuito.
- **Cloudflare Email Routing:** la mejor si Carlos tiene o compra un dominio; con un subdominio de
  DuckDNS no se puede. Si cambia eso, se cambia el adaptador `adapters/mailbox/` por una ruta que
  recibe el mail del Worker, y `mail-in` verifica igual.
- **La API de Gmail con OAuth:** pedir el permiso de leer el correo obliga a una verificación de
  Google o a renovar el permiso cada siete días.
- **Creer solo en el `From` o solo en el `Authentication-Results`:** el primero se falsifica; el
  segundo lo escribe quien recibe, y si un día cambia el proveedor del buzón, se pierde la prueba.

## Consecuencias

- Carlos crea la cuenta de Gmail, le activa la verificación en dos pasos y genera una
  contraseña de aplicación (está en las tareas de la entrega de los mails). Esa contraseña solo abre
  ese buzón, que no tiene nada más que tickets de paso.
- Si Carlos manda desde una dirección que no firma con DKIM, el mail se descarta: hoy Gmail, Outlook
  y casi todos firman.
- La dirección de tickets no es «de Super Tickets» en el nombre del dominio: es una cuenta de Gmail.
  Si algún día Carlos compra un dominio, el buzón puede pasar a Cloudflare Email Routing sin tocar
  el resto.
