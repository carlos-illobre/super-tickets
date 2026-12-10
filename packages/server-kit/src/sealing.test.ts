// Las pruebas del sello: lo sellado se abre solo con la misma clave y el mismo nombre.
import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createSealer, SealError } from './sealing.ts';

const key = randomBytes(32);

describe('el sello con AES-256-GCM', () => {
  it('lo sellado se abre con la misma clave y el mismo nombre, y no lleva el texto a la vista', () => {
    const sealer = createSealer(key);
    const sealed = sealer.seal('una clave larga', 'services:anthropic-api-key');
    expect(sealed[0]).toBe(1);
    expect(sealed.length).toBe(1 + 12 + 16 + Buffer.byteLength('una clave larga'));
    expect(Buffer.from(sealed).toString('utf8')).not.toContain('una clave larga');
    expect(sealer.open(sealed, 'services:anthropic-api-key')).toBe('una clave larga');
  });

  it('sellar dos veces lo mismo da dos resultados distintos (un vector nuevo cada vez)', () => {
    const sealer = createSealer(key);
    const first = sealer.seal('igual', 'n');
    const second = sealer.seal('igual', 'n');
    expect(Buffer.from(first).equals(Buffer.from(second))).toBe(false);
  });

  it('no abre con otro nombre, otra clave, un byte cambiado ni otro formato', () => {
    const sealer = createSealer(key);
    const sealed = sealer.seal('secreto', 'services:mailbox-password');
    expect(() => sealer.open(sealed, 'services:anthropic-api-key')).toThrow(SealError);
    expect(() => createSealer(randomBytes(32)).open(sealed, 'services:mailbox-password')).toThrow(
      SealError,
    );
    const broken = Uint8Array.from(sealed);
    broken[broken.length - 1] = (broken[broken.length - 1] as number) ^ 1;
    expect(() => sealer.open(broken, 'services:mailbox-password')).toThrow(SealError);
    const otherVersion = Uint8Array.from(sealed);
    otherVersion[0] = 2;
    expect(() => sealer.open(otherVersion, 'services:mailbox-password')).toThrow(SealError);
    expect(() => sealer.open(new Uint8Array(10), 'services:mailbox-password')).toThrow(SealError);
  });

  it('la clave tiene que ser de 32 bytes', () => {
    expect(() => createSealer(randomBytes(16))).toThrow(
      'La clave del sello tiene que ser de 32 bytes',
    );
  });
});
