# ADR-018: Los servicios en la base, sellados, con la huella para cambiarlos y sin reiniciar

**Estado:** aceptado.

## Contexto

Carlos carga desde Configuración los datos de los dos servicios de afuera (08 · R7): la clave de
Anthropic y el modelo que lee los tickets (ADR-010), y la casilla de los tickets por mail con su
contraseña de aplicación, la dirección de los tickets y la suya (ADR-013). Hasta ahora eran variables
del `.env` de la VM. Lo que pide la regla:

- las claves se escriben y nunca vuelven al celular: solo sus últimos cuatro caracteres (R7.2);
- si un dato no está guardado en la aplicación, vale el del `.env`, y la pantalla dice de dónde sale
  (R7.3);
- «Probar» con los datos que se están por guardar, sin guardarlos (R7.4);
- guardar pide la huella otra vez, o Google donde no hay huella (R7.5; 01 · R3.5);
- vale enseguida, sin reiniciar el servidor (R7.7);
- la auditoría anota qué cambió, nunca el valor (R7.8);
- una copia de la base sola no alcanza para leerlos (R7.10).

## Decisión

### Sellados con AES-256-GCM y una clave maestra del servidor

- **Dónde:** una fila por dato en `settings.services` (`name`, `sealed`, `updated_at`). Se guardan
  sellados **todos** los datos de los servicios, no solo las claves: la dirección de Carlos también es
  un dato suyo, y un solo camino es más simple que dos.
- **Cómo:** AES-256-GCM de `node:crypto`, con un vector de 12 bytes al azar por cada vez que se sella
  y la etiqueta de 16 bytes. Los datos asociados (AAD) llevan el nombre del dato
  (`services:<name>`): un valor sellado copiado a otra fila no abre. El resultado es
  `1 | vector | etiqueta | cifrado` (el primer byte es la versión del formato). Vive en
  `@carlos-illobre/server-kit` (`sealing.ts`: `createSealer(key)`, con `seal(text, context)` y
  `open(bytes, context)`), sin nada del negocio.
- **La clave maestra:** 32 bytes al azar, en base64, en `SERVICES_MASTER_KEY`, una variable del
  `.env` que solo recibe el contenedor del servidor. La genera `install.sh` con `openssl rand
  -base64 32` si no está, y no la muestra. **Nunca va a la base**: una copia de la base sin el `.env`
  no abre nada. Una clave que no son 32 bytes en base64 no arranca el servidor.
- **Sin la clave maestra** el servidor arranca igual: los servicios salen del `.env`, la pantalla los
  muestra con «Del servidor» y no se pueden guardar (`503 no-master-key`; R7.10). Así una VM que
  todavía no corrió el `install.sh` nuevo sigue andando.
- **Un valor que no abre** (otra clave maestra, una fila rota) no frena el servidor: ese dato se toma
  del `.env` y la auditoría anota `service-unreadable` con su nombre, una vez al arrancar.
- **Cambiar la clave maestra** no está previsto: los valores guardados dejan de abrir y se vuelven a
  cargar desde la aplicación. No vale la pena un mecanismo de rotación para siete datos.

### La confirmación: la prueba va en el mismo pedido que guarda

Guardar (`PUT /api/settings/services/ai` o `/mail`) lleva en el cuerpo una **prueba** de que es
Carlos, que el servidor verifica antes de guardar y que sirve una sola vez:

- **La huella:** la aplicación pide `POST /api/sign-in/confirm-options`, que da las opciones de
  WebAuthn con un desafío de un solo uso (`webauthn-confirm`, 2 minutos, atado al dispositivo de la
  sesión), si ese dispositivo tiene una huella habilitada. El celular pide la huella
  (`userVerification: 'required'`) y la respuesta va en el pedido que guarda: `{ passkey: <respuesta> }`.
  El servidor toma el desafío (de un solo uso), comprueba que sea de esta sesión y verifica la firma
  con una huella habilitada, igual que al entrar (ADR-012).
- **Google:** si el dispositivo no tiene huella (un celular sin habilitarla o la computadora),
  `confirm-options` responde `{ passkey: null }` y la aplicación muestra el botón de Google (el mismo
  marco que en la pantalla de entrar, con un `nonce` nuevo). El pase va en el pedido: `{ google:
  <pase> }`, y se verifica como al entrar: firma, destinatario, `nonce` de un solo uso,
  `OWNER_GOOGLE_EMAIL` y el `sub` guardado.
- La verifica la fachada de `sign-in` (`confirmations.verify(session, proof)`), que `settings` usa por
  su puerto `Confirmations` (como `TrustedDevices`). Tiene el tope de intentos de entrar (10 por minuto
  por sesión) y la auditoría anota `confirmed` o `confirmation-rejected`, con el método. Si no se
  confirma: `403 confirmation-failed`, no se guarda nada, y la sesión sigue igual.

Esto es lo más seguro y simple: no hay una sesión «elevada» que dure ni un pase de confirmación
guardado en el servidor; cada cambio trae su propia prueba, y una prueba robada no sirve para otro
cambio. Google es el respaldo porque ya es la otra forma de entrar (01 · R1.1): no hay contraseña ni
otro factor que mantener.

### Probar

- **La IA:** `GET /v1/models/{modelo}` de la API de Anthropic con la clave a probar
  (`checkKey` en `@carlos-illobre/ai-extract`). **No cuesta nada** y confirma las dos cosas: la clave
  (401 o 403: «la clave no sirve») y el modelo (404: «el modelo no existe»). No confirma el saldo: eso
  lo dice la primera lectura (02 · R5). La dirección de la API va fija, como al leer.
- **El mail:** entrar a la casilla por IMAP sobre TLS (993) y salir (`checkMailbox` en
  `@carlos-illobre/mail-in`), con un tope de 20 segundos. «La casilla no aceptó la contraseña» si
  IMAP rechaza la entrada; si no, «no se pudo llegar al servidor de la casilla».
- **Con la clave en blanco** se prueba la que vale ahora. La contraseña de la casilla guardada solo
  se usa con el mismo servidor y la misma casilla: para probar otra hay que escribirla (`400
  password-required`). Así un pase robado no puede mandar la contraseña guardada a un servidor suyo.
- Las pruebas tienen su tope (10 por minuto por sesión) y no guardan ni anotan nada.

### Sin reiniciar

- `settings` guarda en memoria los valores ya abiertos y los que valen (lo guardado, si no, lo del
  `.env`), y los renueva al guardar. La memoria del servidor ya tenía la clave cuando venía del `.env`.
- **El lector** (`adapters/receipt-readers/claude`) recibe una función que le da la clave y el
  modelo, y la llama al empezar cada lectura: la próxima usa lo nuevo; la que está leyendo termina
  con lo anterior.
- **El buzón:** `settings` avisa a quien escucha (`onMailboxChange`) cuando cambian los datos del
  mail. `receipt-upload` corta la conexión IMAP que tenía y abre otra con los datos nuevos, o ninguna
  si quedaron incompletos. El puerto `Mailbox` pasa a recibir la cuenta en cada `listen` y devolver
  cómo pararla.

### Lo que se valida al guardar

El modelo, uno de la tabla de precios del lector (`aiModels`, que conecta `modules.ts`); las
direcciones, direcciones de mail; el servidor de la casilla, un nombre de servidor con al menos un
punto (no una dirección IP ni un nombre de la red interna, como `db`); las claves, hasta 200
caracteres. El puerto es siempre 993, con TLS.

## Opciones descartadas

- **Dejarlos en el `.env`:** es lo que Carlos quiere dejar de hacer.
- **Guardarlos en la base sin sellar:** cualquier copia de la base, o un error que la muestre,
  entrega la clave de la IA, que cuesta plata.
- **Sellarlos con una clave que sale de la huella (WebAuthn PRF):** el servidor necesita la clave de
  la IA para leer un ticket que llega por mail con la aplicación cerrada, cuando no hay huella.
- **Un servicio de claves en la nube (KMS):** otra cuenta y otro proveedor para siete datos; el costo
  cero manda (constitución, VII).
- **libsodium:** `node:crypto` ya trae AES-256-GCM; una dependencia menos.
- **Una sesión «recién confirmada» que dura unos minutos, o un pase de confirmación aparte:** más
  estado en el servidor y una ventana en la que cualquier pedido con esa sesión cambia los servicios.
- **Pedir solo que la sesión sea reciente:** no prueba que la persona esté ahí ahora.
- **Probar la IA leyendo un texto corto:** cuesta (poco), y la consulta del modelo alcanza para saber
  si la clave anda.

## Consecuencias

- `install.sh` agrega `SERVICES_MASTER_KEY` al `.env` la próxima vez que se corre; hasta entonces, los
  servicios se ven y no se guardan desde la aplicación. Perder el `.env` es perder lo guardado (como
  todo lo demás: no hay copias, ADR-015).
- El servidor sale a un servidor de correo que se elige desde la aplicación (antes, solo del `.env`):
  hace falta sesión y la huella, el puerto es fijo y la contraseña guardada no viaja a otro servidor.
- Las variables del `.env` de los servicios (`ANTHROPIC_API_KEY`, `RECEIPT_READER_MODEL`,
  `MAILBOX_*`, `RECEIPTS_ADDRESS`, `OWNER_MAIL_ADDRESS`) siguen valiendo, como respaldo de lo que no
  esté guardado. Dejan de ser obligatorias y de ir «todas o ninguna»: la pantalla dice qué falta.
