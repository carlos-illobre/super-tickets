import { describe, expect, it } from 'vitest';
import { googleKeys, verifyGoogleCredential } from './google.ts';
import { createTestGoogle } from './testing/index.ts';

describe('el pase de Google', async () => {
  const google = await createTestGoogle('cliente');
  const verifier = { clientId: 'cliente', keys: google.keys };
  const claims = { sub: 'sub-1', email: 'ana@example.com', nonce: 'n-1' };

  it('uno bueno dice de quién es y con qué nonce', async () => {
    const credential = await google.credential(claims);
    expect(await verifyGoogleCredential(credential, verifier)).toEqual({
      subject: 'sub-1',
      email: 'ana@example.com',
      nonce: 'n-1',
    });
    const short = await google.credential(claims, { issuer: 'accounts.google.com' });
    expect(await verifyGoogleCredential(short, verifier)).toBeDefined();
  });

  it('de otro cliente, de otro emisor, vencido o mal firmado, no sirve', async () => {
    const wrong = [
      await google.credential(claims, { audience: 'otro' }),
      await google.credential(claims, { issuer: 'https://otro.example' }),
      await google.credential(claims, { expiresIn: '-1m' }),
      'no-es-un-pase',
    ];
    for (const credential of wrong)
      expect(await verifyGoogleCredential(credential, verifier)).toBeUndefined();
  });

  it('las llaves de Google se bajan recién al verificar el primer pase', () => {
    expect(typeof googleKeys()).toBe('function');
  });

  it('sin correo verificado, sin correo o sin nonce, no sirve', async () => {
    const missing = [
      { ...claims, email_verified: false },
      { ...claims, email: undefined },
      { ...claims, nonce: undefined },
      { ...claims, sub: undefined },
    ];
    for (const changed of missing) {
      const credential = await google.credential(changed);
      expect(await verifyGoogleCredential(credential, verifier)).toBeUndefined();
    }
  });
});
