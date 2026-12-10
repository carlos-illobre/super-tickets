# @carlos-illobre/sign-in

Entrar con Google y con la huella (WebAuthn, «passkey»), y las sesiones opacas, para un servidor
Hono con su propia base. El paquete no guarda nada por su cuenta: quien lo usa le da las consultas
(`SessionData`, `OneUseData`) y decide qué cuenta puede entrar.

## Entrada `./server`

- `verifyGoogleCredential`: el pase de Google (firma con sus llaves, emisor, destinatario igual al
  cliente, vencimiento, correo verificado y `nonce`). `googleKeys()` baja las llaves de Google.
- `registrationOptions`, `verifyRegistration`, `authenticationOptions`, `verifyAuthentication`,
  `readResponse`: la huella, siempre con la verificación de la persona, ES256 y credencial
  residente. Un contador en 0 (las huellas que se sincronizan) se acepta.
- `createSessions`: el pase de 32 bytes al azar (`newToken`), del que se guarda solo su huella
  (`tokenHash`), con las sesiones ya vistas en memoria, el último uso escrito como mucho una vez por
  `touchEveryMs` y el vencimiento por falta de uso y por tiempo desde la entrada.
- `readSessionCookie`, `writeSessionCookie`, `clearSessionCookie`: la cookie `__Host-session`,
  `HttpOnly`, `Secure` y `SameSite=Strict`.
- `createOneUse`: el `nonce` de Google y los desafíos de la huella, de un solo uso, con vencimiento y
  un tope de vivos.
- `createAttempts`: el tope de intentos por clave (dirección, dispositivo), con 429 y `Retry-After`.

## Entrada `./browser`

- `startGoogleFrame`: la página del marco del botón de Google. Espera qué dibujar, baja el script de
  Google recién entonces, dibuja el botón y le pasa a la aplicación si quedó dibujado (o no, sin
  conexión) y el pase.
- `connectGoogleFrame`: la aplicación del lado del marco. Las dos puntas solo escuchan mensajes del
  mismo origen y de la otra.
- `createPasskey`, `signWithPasskey`: la huella con lo que traen los navegadores
  (`parse…FromJSON`, `toJSON`); si se cancela, nada. `canUsePasskey`: si el aparato tiene una huella
  que el navegador puede usar.

## Entrada `./testing`

`createTestGoogle` (un Google que firma pases con llaves de cada corrida) y `createAuthenticator` (una
huella que crea credenciales y firma desafíos), para probar sin la cuenta ni el celular de verdad.

Depende de `@carlos-illobre/server-kit` (el reloj, el límite de pedidos y los errores).

## De dónde sale

De `src/server/modules/sign-in/` de Ferrebress, en el commit `b278702` (`google/verify.ts`,
`passkeys/webauthn.ts`, `sessions/cookie.ts`, `sessions/store.ts`, `sessions/rules.ts`) y de sus
dobles de prueba (`src/server/testing/sign-in/google.ts` y `authenticator.ts`); del navegador, de
`src/app/modules/sign-in/google/` (`messages.ts`, `connect.ts`, `page/frame.ts`, `page/button.ts`) y
`passkeys/webauthn.ts`; sus ADR-006 y ADR-015. Qué cambió:

- Sin personas, roles ni permisos: qué cuenta entra lo decide quien lo usa. Para que Ferrebress lo
  adopte, su tabla de personas responde esa pregunta en lugar de la cuenta única de Super Tickets.
- Sin la llave de prueba del dispositivo, sin entrar sin conexión y sin el QR para la computadora.
- Las sesiones y lo de un solo uso no saben dónde se guardan: reciben las consultas.
- Los vencimientos de la sesión son dos números que se pasan al armarla (en Ferrebress los fija
  Administración).
- El marco avisa también cuando no pudo dibujar el botón, y «olvidar la cuenta elegida» después de
  «Salir» llega en el mensaje en lugar de leerse del almacenamiento del dispositivo. La dirección
  del script de Google es fija (las pruebas de punta a punta la interceptan).

## Qué lo ata todavía a un proyecto

Que el servidor sea Hono (la cookie y la respuesta del tope de intentos).
