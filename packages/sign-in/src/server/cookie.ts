// La cookie de la sesión (ADR-012): `__Host-session`, que la página no puede leer (HttpOnly), viaja
// solo por HTTPS a este mismo sitio (Secure, __Host-, Path=/) y nunca desde otro sitio
// (SameSite=Strict).
import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';

const name = 'session';
const options = { prefix: 'host', path: '/', secure: true } as const;

export const readSessionCookie = (c: Context): string | undefined => getCookie(c, name, 'host');

export const writeSessionCookie = (c: Context, token: string, maxAgeMs: number): void =>
  setCookie(c, name, token, {
    ...options,
    httpOnly: true,
    sameSite: 'Strict',
    maxAge: Math.floor(maxAgeMs / 1000),
  });

export const clearSessionCookie = (c: Context): void => {
  deleteCookie(c, name, options);
};
