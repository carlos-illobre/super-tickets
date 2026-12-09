// La huella en el navegador (ADR-012): las opciones y las respuestas en JSON, y si la persona cancela
// o el aparato no puede, la pantalla sigue como estaba.
// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { canUsePasskey, createPasskey, signWithPasskey } from './webauthn.ts';

const credential = { toJSON: () => ({ id: 'credencial' }) };

function stub(found: unknown, available: () => Promise<boolean> = async () => true) {
  vi.stubGlobal('PublicKeyCredential', {
    parseCreationOptionsFromJSON: (options: unknown) => ({ parsed: options }),
    parseRequestOptionsFromJSON: (options: unknown) => ({ parsed: options }),
    isUserVerifyingPlatformAuthenticatorAvailable: available,
  });
  const credentials = { create: vi.fn(async () => found), get: vi.fn(async () => found) };
  vi.stubGlobal('navigator', { credentials });
  return credentials;
}

afterEach(() => vi.unstubAllGlobals());

describe('la huella', () => {
  it('crea y firma con las opciones del servidor y devuelve la respuesta en JSON', async () => {
    const credentials = stub(credential);
    expect(await createPasskey({ challenge: 'a' })).toEqual({ id: 'credencial' });
    expect(credentials.create).toHaveBeenCalledWith({ publicKey: { parsed: { challenge: 'a' } } });
    expect(await signWithPasskey({ challenge: 'b' })).toEqual({ id: 'credencial' });
    expect(credentials.get).toHaveBeenCalledWith({ publicKey: { parsed: { challenge: 'b' } } });
    expect(await canUsePasskey()).toBe(true);
  });

  it('si se cancela o no hay credencial, nada', async () => {
    stub(null);
    expect(await signWithPasskey({})).toBeUndefined();
    const credentials = stub(credential, async () => {
      throw new Error('sin WebAuthn');
    });
    credentials.create.mockRejectedValue(new DOMException('cancelada', 'NotAllowedError'));
    credentials.get.mockRejectedValue(new DOMException('cancelada', 'NotAllowedError'));
    expect(await createPasskey({})).toBeUndefined();
    expect(await signWithPasskey({})).toBeUndefined();
    expect(await canUsePasskey()).toBe(false);
  });
});
