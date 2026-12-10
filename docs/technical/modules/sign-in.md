# sign-in (01 · Entrar)

Entrar con Google o con la huella, la sesión y los celulares con la huella (`trustedDevice`: cada
uno guarda su credencial WebAuthn, la «passkey»). Lo tecnológico está en `packages/sign-in`
(entradas `server` y `browser`); el módulo lo enchufa con la cuenta única de
Super Tickets. Decisión: ADR-012.

## Tablas (esquema `sign_in`)

| Tabla | Columnas |
|---|---|
| `owner` | una fila: `google_sub` (nulo hasta la primera entrada), `updated_at` |
| `sessions` | `id`, `token_hash` (SHA-256, único), `device_id`, `method` (`google` \| `passkey`), `created_at`, `last_seen_at`, `closed_at` |
| `trusted_devices` | `id`, `credential_id` (único), `public_key`, `counter`, `transports`, `device_id`, `device_name`, `created_at`, `last_used_at`, `removed_at` |
| `nonces` | `value` (el `nonce` o el desafío), `purpose` (`google` \| `webauthn-register` \| `webauthn-sign-in` \| `webauthn-confirm`), `device_id` y `device_name` (los de la huella que se habilita), `expires_at` (Google, 10 minutos; WebAuthn, 2), de un solo uso; hasta 100 vivos (ADR-012) |

Una huella quitada queda con `removed_at` un minuto, para «Deshacer», y después se borra. La
auditoría va aparte, en SQLite (`AUDIT_PATH`): `signed-in`, `sign-in-rejected` (con el motivo, sin
el correo), `signed-out`, `trusted-device-added`, `-removed` y `-restored`, y `confirmed` y
`confirmation-rejected` (R3.5).

## La fachada (`index.ts`)

`devices.list(session)`: los celulares con la huella y si este puede habilitarla, lo mismo que
`GET /trusted-devices`, para que Configuración lo traiga con todo lo demás (08 · pantalla 1).

`confirmations.verify(session, proof)` (R3.5; ADR-018): `proof` es `{ passkey: <respuesta de
WebAuthn> }` o `{ google: <pase> }`. La huella: toma el desafío (de un solo uso, `webauthn-confirm`,
del dispositivo de la sesión) y verifica la firma con una huella habilitada, como al entrar, y anota
su uso. Google: el pase con el `nonce` de un solo uso, `OWNER_GOOGLE_EMAIL` y el `sub` guardado. Tope:
10 por minuto por sesión. Anota `confirmed` o `confirmation-rejected` con el método. Devuelve si
confirmó; la sesión no cambia.

## API (`/api/sign-in/…`)

| Ruta | Entra | Sale |
|---|---|---|
| `POST /start` | `{ deviceId }` | `{ passkey: { options } \| null }`: si ese dispositivo tiene una huella habilitada, las opciones para pedirla enseguida (R2.1) |
| `POST /google-nonce` | — | `{ nonce, clientId }`, recién cuando la pantalla va a mostrar el botón de Google (ADR-012); el cliente va acá así la aplicación no lo lleva armado |
| `POST /google` | `{ credential, deviceId }` | `{ offerPasskey }` (el dispositivo no tiene huella) y la cookie; `403 not-allowed` si no es la cuenta (R1.2); `401 google-failed` si el pase o el `nonce` no sirven |
| `POST /passkey` | `{ deviceId, response }` | `{ ok }` y la cookie; `401 passkey-failed` |
| `POST /trusted-devices/register-options` | `{ deviceId, deviceName }` | opciones de WebAuthn; `403 google-required` sin una sesión de Google en ese dispositivo o si ya tiene huella (R2.3) |
| `POST /trusted-devices` | `{ deviceId, response }` | `{ ok }`: la huella habilitada; `401 passkey-failed` |
| `GET /trusted-devices` | — | `{ today, canTrustThisDevice, trustedDevices: [{ id, deviceName, createdAt, lastUsedAt: { date, time }, isThisDevice }] }` (R4.1; 08 · R4.1) |
| `DELETE /trusted-devices/:id` | — | `{ undoUntil }`; `POST /trusted-devices/:id/restore` la vuelve (R4.2) |
| `POST /sign-out` | — | cierra la sesión y borra la cookie (R3.4) |
| `POST /confirm-options` | `{ deviceId }` | `{ passkey: { options } \| null }`, con sesión (R3.5; ADR-018): si el dispositivo de la sesión tiene huella, las opciones de WebAuthn con un desafío `webauthn-confirm` de 2 minutos, atado a ese dispositivo; si no, `null` y la aplicación ofrece Google (con `/google-nonce`). `400` si `deviceId` no es el de la sesión |

`/start`, `/google-nonce`, `/google` y `/passkey` no exigen sesión y tienen tope de 10 intentos por
minuto por dirección y por dispositivo (`429 too-many-requests`, también si ya hay 100 de un solo uso
vivos). `/sign-out` tampoco la exige: con una vencida, igual borra la cookie.

## Eventos

No publica ni escucha.

## Pantallas

- **1 · Entrar (`useSignIn`):** `{ state: 'checking' | 'asking-passkey' | 'choose' | 'offline' |
  'rejected', canUsePasskey, isPhone }`. Al abrir llama a `/start`: si falla por conexión,
  `offline` con «Reintentar» (R2.5); si hay huella en el dispositivo, la pide sin tocar nada; si se
  cancela, `choose`. El marco de Google (`google-button.html`) se monta recién en `choose`, con un
  `nonce` pedido en ese momento. En la computadora, solo Google (R2.4). Acciones: `usePasskey()`,
  `googleSignedIn(credential)` (lo avisa el marco de `google-button.html`), `retry()`.
- **2 · ¿Usar la huella? (`useOfferPasskey`):** se muestra una vez después de Google si
  `offerPasskey` y el dispositivo puede; «Ahora no» se anota en `localStorage` y no vuelve (R2.3).
  Acciones: `accept()`, `notNow()`.
- **La confirmación para guardar un servicio** (R3.5; 08 · R7.5) no es una pantalla de este módulo:
  su fachada de la aplicación da `confirmWithPasskey()` (pide `/confirm-options` y, si hay huella, la
  pide con `signWithPasskey`; devuelve la prueba, `cancelled` o `no-passkey`) y `createGoogleEntry`,
  el mismo botón de Google de Entrar, que Configuración monta en su hoja para pedir el pase.
- **El candado de los 5 minutos** (R3.2) es del marco (`shell/lock.ts`): anota la hora al ocultarse y,
  pasados 5 minutos, tapa la pantalla con Entrar sin perder dónde estaba (R3.3).

## Cuentas

Ninguna del negocio.

## Seguridad

- **Datos:** la sesión, las huellas (llave pública, nunca secreta) y el `sub` de Google. Ningún dato
  de otra cuenta que intente entrar (R1.2).
- **Quién:** entrar, cualquiera (es la puerta); todo lo demás, con sesión. Habilitar una huella exige
  una sesión abierta con Google en ese mismo dispositivo.
- **Entrada de afuera:** el pase de Google (firma, emisor, destinatario, vencimiento, `nonce`, correo
  verificado e igual a `OWNER_GOOGLE_EMAIL`, y el `sub` guardado); las respuestas de WebAuthn
  (origen, identificador del sitio, desafío de un solo uso, verificación del usuario, contador; un
  contador en 0, el de las huellas que se sincronizan, se acepta). El `deviceId` es un dato del
  celular, no una prueba: solo elige qué ofrecer.
- **`google-button.html`** tiene su propia política de contenido, la única que nombra a Google:
  `script-src 'self' https://accounts.google.com/gsi/client; frame-src https://accounts.google.com/gsi/;
  connect-src 'self' https://accounts.google.com/gsi/; style-src 'self'
  https://accounts.google.com/gsi/style; frame-ancestors 'self'`, con `default-src 'none'` para todo
  lo demás, `X-Frame-Options SAMEORIGIN` y `Referrer-Policy strict-origin-when-cross-origin` (Google
  mira de qué sitio viene el botón; la aplicación sigue con `no-referrer`). Le pasa el pase a la
  aplicación con `postMessage`, y la aplicación solo acepta mensajes de su mismo origen.
- **Secretos:** `GOOGLE_CLIENT_ID` (público), `OWNER_GOOGLE_EMAIL`. La cookie es `__Host-`,
  `HttpOnly`, `Secure`, `SameSite=Strict`; la base guarda solo la huella del pase. Topes del servidor:
  12 horas sin pedidos, 24 horas desde la entrada. Cada entrada, rechazo y cambio de huella va a la
  auditoría.
