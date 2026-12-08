# sign-in (01 · Entrar)

Entrar con Google o con la huella, la sesión y los celulares con la huella (`trustedDevice`: cada
uno guarda su credencial WebAuthn, la «passkey»). Lo tecnológico está en `packages/sign-in`
(entradas `server` y `browser`); el módulo lo enchufa con la cuenta única de
Supermercado. Decisión: ADR-012.

## Tablas (esquema `sign_in`)

| Tabla | Columnas |
|---|---|
| `owner` | una fila: `google_sub` (nulo hasta la primera entrada), `updated_at` |
| `sessions` | `id`, `token_hash` (SHA-256, único), `device_id`, `method` (`google` \| `passkey`), `created_at`, `last_seen_at`, `closed_at` |
| `trusted_devices` | `id`, `credential_id` (único), `public_key`, `counter`, `transports`, `device_id`, `device_name`, `created_at`, `last_used_at`, `removed_at` |
| `nonces` | `value`, `purpose` (`google` \| `webauthn-register` \| `webauthn-sign-in`), `challenge`, `expires_at` (2 minutos), de un solo uso |

La auditoría va aparte, en SQLite (`AUDIT_PATH`).

## API (`/api/sign-in/…`)

| Ruta | Entra | Sale |
|---|---|---|
| `POST /start` | `{ deviceId }` | `{ googleNonce, passkey: { options } \| null }`: si ese dispositivo tiene una huella habilitada, las opciones para pedirla enseguida (R2.1) |
| `POST /google` | `{ credential, deviceId }` | `{ offerPasskey }` y la cookie; `403 not-allowed` si no es la cuenta (R1.2) |
| `POST /passkey` | `{ deviceId, response }` | la cookie; `401 passkey-failed` |
| `POST /trusted-devices/register-options` | `{ deviceId, deviceName }` | opciones de WebAuthn (exige sesión de Google, R2.3) |
| `POST /trusted-devices` | `{ deviceId, response }` | la huella habilitada |
| `GET /trusted-devices` | — | `[{ id, deviceName, createdAt, lastUsedAt, isThisDevice }]` (R4.1) |
| `DELETE /trusted-devices/:id` | — | `{ undoUntil }`; `POST /trusted-devices/:id/restore` la vuelve (R4.2) |
| `POST /sign-out` | — | cierra la sesión y borra la cookie (R3.4) |

`/start`, `/google` y `/passkey` no exigen sesión y tienen tope de 10 intentos por minuto.

## Eventos

No publica ni escucha.

## Pantallas

- **1 · Entrar (`useSignIn`):** `{ state: 'checking' | 'asking-passkey' | 'choose' | 'offline' |
  'rejected', canUsePasskey, isPhone }`. Al abrir llama a `/start`: si falla por conexión,
  `offline` con «Reintentar» (R2.5); si hay huella en el dispositivo, la pide sin tocar nada; si se
  cancela, `choose`. En la computadora, solo Google (R2.4). Acciones: `usePasskey()`,
  `googleSignedIn(credential)` (lo avisa el marco de `google-button.html`), `retry()`.
- **2 · ¿Usar la huella? (`useOfferPasskey`):** se muestra una vez después de Google si
  `offerPasskey` y el dispositivo puede; «Ahora no» se anota en `localStorage` y no vuelve (R2.3).
  Acciones: `accept()`, `notNow()`.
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
  (origen, identificador del sitio, desafío de un solo uso, verificación del usuario, contador). El
  `deviceId` es un dato del celular, no una prueba: solo elige qué ofrecer.
- **Secretos:** `GOOGLE_CLIENT_ID` (público), `OWNER_GOOGLE_EMAIL`. La cookie es `__Host-`,
  `HttpOnly`, `Secure`, `SameSite=Strict`; la base guarda solo la huella del pase. Topes del servidor:
  12 horas sin pedidos, 24 horas desde la entrada. Cada entrada, rechazo y cambio de huella va a la
  auditoría.
