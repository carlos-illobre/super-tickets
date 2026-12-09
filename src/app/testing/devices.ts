// La huella de prueba (ADR-006): lo que el navegador del celular haría con WebAuthn, sin aparato.
// `answer` dice qué hace la persona cuando se le pide la huella.
import { vi } from 'vitest';

export type PasskeyAnswer = 'ok' | 'cancel';

export function fakePasskey({ available = true, answer = 'ok' as PasskeyAnswer } = {}) {
  const credential = { toJSON: () => ({ id: 'credencial', response: {} }) };
  const respond = vi.fn(async () => {
    if (answer === 'cancel') throw new DOMException('cancelada', 'NotAllowedError');
    return credential;
  });
  vi.stubGlobal('PublicKeyCredential', {
    parseCreationOptionsFromJSON: (options: unknown) => options,
    parseRequestOptionsFromJSON: (options: unknown) => options,
    isUserVerifyingPlatformAuthenticatorAvailable: async () => available,
  });
  Object.defineProperty(navigator, 'credentials', {
    configurable: true,
    value: { create: respond, get: respond },
  });
  return {
    asked: () => respond.mock.calls.length,
    answer(next: PasskeyAnswer) {
      answer = next;
    },
  };
}
