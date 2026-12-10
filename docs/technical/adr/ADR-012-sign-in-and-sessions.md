# ADR-012: Entrar con Google y con la huella, una sola cuenta, sesiones propias

**Estado:** aceptado. Toma los ADR-006 y ADR-015 de Ferrebress, y su ADR-004 para la auditoría.

## Contexto

Solo Carlos entra (01 · R1): con la huella de un celular que habilitó, o con su cuenta de Google, la
única aceptada, fijada en el servidor. En la computadora, solo con Google (R2.4). Se pide entrar al
abrir la aplicación y al volver después de más de 5 minutos oculta (R3.1, R3.2); antes de eso, sigue
donde estaba. Sin conexión no se entra (R2.5). «Salir» cierra la sesión enseguida (R3.4). Los
celulares con la huella se ven y se quitan, con «Deshacer» (R4).

## Decisión

### Cómo se entra (`packages/sign-in`)

- **Google:** el botón de Google Identity Services vive en una página propia
  (`google-button.html`) dentro de un marco de la aplicación, como en Ferrebress: así la política de
  contenido de toda la aplicación no deja entrar nada de Google, y solo esa página lo carga. **El
  marco se carga recién cuando la pantalla ofrece Google** (en la computadora, al abrir; en un
  celular con huella, recién si se cancela o falla la huella): el botón de Google baja unos 170 KB
  la primera vez (lo midió Ferrebress), y no se gastan en cada apertura con la huella. El
  servidor da un `nonce` de un solo uso, que vale 10 minutos, verifica el pase con `jose` (firma con las llaves de Google,
  emisor, destinatario igual a `GOOGLE_CLIENT_ID`, vencimiento, correo verificado, el `nonce`) y
  acepta solo si el correo es `OWNER_GOOGLE_EMAIL` y, una vez visto, el mismo `sub` de Google
  (guardado la primera vez). Cualquier otra cuenta: «Esta cuenta no puede entrar a Super Tickets», sin
  guardar nada de ella (R1.2); solo queda en la auditoría que hubo un intento, sin el correo.
- **Los `nonce` y desafíos** se guardan en la base con su vencimiento (Google, 10 minutos; WebAuthn,
  2) y se borran al usarlos o vencer; como los pide cualquiera sin sesión, hay como mucho 100 vivos
  (pasado eso, `/start` responde `429`), además del límite de intentos. Si la pantalla de entrar
  queda a la vista más de 10 minutos, el `nonce` se renueva al volver a la vista o al tocar el
  botón, nunca con un temporizador (00 · R3.7).
- **La huella (WebAuthn, passkey):** con `@simplewebauthn/server` y su par del navegador. Se habilita
  después de entrar con Google en un celular que puede (R2.3): la verificación del usuario es
  obligatoria (`userVerification: 'required'`), ES256, credencial residente. El identificador del sitio
  es el dominio de la aplicación. Cada huella se guarda con el dispositivo que la creó y su nombre (el que
  da el celular, R4.1).
- **Qué ofrece la pantalla:** si el dispositivo tiene una huella habilitada en este celular (su
  identificador local está en la lista del servidor), pide la huella enseguida (R2.1). «Es un
  celular» sale de capacidades, no del ancho: `isUserVerifyingPlatformAuthenticatorAvailable()` y un
  puntero táctil principal. En la computadora solo se ofrece Google (R2.4).
- **Sin conexión,** la pantalla lo detecta antes de pedir nada (el pedido inicial falla) y muestra
  «Hace falta conexión para entrar» con «Reintentar», sin pedir la huella (R2.5).

### La sesión

- **Un pase opaco** de 32 bytes al azar en una cookie `__Host-session`, `HttpOnly`, `Secure`,
  `SameSite=Strict`. La base guarda solo su huella (SHA-256); la memoria del servidor, una copia de las
  sesiones ya vistas, así comprobar un pedido no consulta la base. `last_seen_at` se escribe como
  mucho una vez por minuto por sesión, no en cada pedido.
- **Cada entrada abre una sesión nueva** y cierra la anterior de ese dispositivo.
- **Cuándo se pide entrar:**
  - **Al abrir la aplicación, siempre** (R3.1): el arranque no usa la cookie que haya quedado; muestra
    la pantalla de entrar y, al entrar, el servidor cierra la sesión anterior del dispositivo.
  - **Al volver después de más de 5 minutos oculta** (R3.2): la aplicación anota la hora al
    ocultarse (`visibilitychange`) y, al volver, si pasaron más de 5 minutos, tapa la pantalla con la
    de entrar sin borrar dónde estaba; al entrar, sigue ahí (R3.3). Ningún pedido sale mientras
    está tapada.
  - **El servidor pone dos topes** por si la aplicación no lo hiciera (un pase robado, una pestaña
    olvidada en la computadora): la sesión vence a las 12 horas sin pedidos y a las 24 horas de haber
    entrado. Con la aplicación abierta y sin usar, la regla no pide entrar (no cuenta el tiempo a la
    vista); estos topes son solo un límite de seguridad.
- **«Salir»** cierra la sesión en el servidor, borra la cookie y deja la pantalla de entrar; la
  historia del navegador se reemplaza, así «atrás» no muestra nada de adentro (E12).
- **Sin entrar no se ve nada:** toda ruta de `/api`, salvo las de entrar y la salud, exige la sesión;
  la aplicación, sin sesión, muestra solo la pantalla de entrar aunque llegue a una dirección de
  adentro (R1.3, E06).

### Los celulares con la huella

- «Quitar» marca la huella como quitada (`removed_at`) y deja de servir para entrar en ese momento;
  «Deshacer» la vuelve a habilitar durante un minuto. Pasado el minuto, se borra (R4.2).
- Con Google desde otro celular se quita el perdido (R4.3).

### Límites y auditoría

- **Límites de intentos** (del `server-kit`): 10 por minuto por dirección y por dispositivo en las
  rutas de entrar.
- **La auditoría** (`packages/audit`, SQLite por año): cada entrada, salida, intento rechazado,
  huella habilitada o quitada, y los mails descartados por no ser de Carlos (ADR-013). Sirve para
  mirar en la máquina si algo raro pasó; no tiene pantalla.

## Opciones descartadas

- **JWT:** no se puede cerrar al instante; las razones del ADR-015 de Ferrebress valen igual.
- **Un framework de autenticación (better-auth):** las razones del ADR-006 de Ferrebress, más que acá
  hay una sola cuenta.
- **Dejar la sesión abierta días y pedir solo la huella:** Carlos pidió que se pida al abrir.
- **Llevar la cuenta de los 5 minutos en el servidor:** obligaría a avisarle al ocultarse, y oculta la
  aplicación no pide nada (00 · R3.7).
- **El QR de Ferrebress para entrar en la computadora:** la regla dice que en la computadora se entra
  solo con Google.

## Consecuencias

- El candado de los 5 minutos lo pone la aplicación: alguien con el celular desbloqueado y la
  aplicación abierta la ve, como cualquier otra aplicación abierta. Los topes del servidor limitan un
  pase robado a 24 horas.
- La cuenta de Google permitida se fija en el `.env` (`OWNER_GOOGLE_EMAIL`), y su `sub` se guarda la
  primera vez que entra; cambiar de cuenta es cambiar el `.env` y borrar ese `sub` en la base.
- Las huellas de Google se sincronizan entre los dispositivos de la misma cuenta de Google: el
  servidor no puede saber en qué aparato se usó. La lista muestra el dispositivo donde se habilitó.
