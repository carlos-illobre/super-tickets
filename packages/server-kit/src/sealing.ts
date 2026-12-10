// El sello: guarda un texto cifrado con AES-256-GCM y una clave de 32 bytes que nunca va a la base
// (ADR-018 de Super Tickets). Cada vez lleva un vector de 12 bytes al azar y la etiqueta de 16; el
// contexto (por ejemplo, el nombre del dato) va como dato asociado, así un valor copiado a otro
// lugar no abre. El formato es `1 | vector | etiqueta | cifrado`, con el primer byte de versión.
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const version = 1;
const ivBytes = 12;
const tagBytes = 16;

export type Sealer = {
  seal(text: string, context: string): Uint8Array;
  open(sealed: Uint8Array, context: string): string;
};

// Lo sellado no abre: otra clave, otro contexto, un byte cambiado u otro formato. Sin más detalle.
export class SealError extends Error {
  constructor() {
    super('No se pudo abrir el valor sellado');
  }
}

export function createSealer(key: Uint8Array): Sealer {
  if (key.length !== 32) throw new Error('La clave del sello tiene que ser de 32 bytes');
  return {
    seal(text, context) {
      const iv = randomBytes(ivBytes);
      const cipher = createCipheriv('aes-256-gcm', key, iv, { authTagLength: tagBytes });
      cipher.setAAD(Buffer.from(context, 'utf8'));
      const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
      return Buffer.concat([Buffer.of(version), iv, cipher.getAuthTag(), body]);
    },
    open(sealed, context) {
      if (sealed.length < 1 + ivBytes + tagBytes || sealed[0] !== version) throw new SealError();
      const bytes = Buffer.from(sealed);
      const iv = bytes.subarray(1, 1 + ivBytes);
      const tag = bytes.subarray(1 + ivBytes, 1 + ivBytes + tagBytes);
      const decipher = createDecipheriv('aes-256-gcm', key, iv, { authTagLength: tagBytes });
      decipher.setAAD(Buffer.from(context, 'utf8'));
      decipher.setAuthTag(tag);
      try {
        return Buffer.concat([
          decipher.update(bytes.subarray(1 + ivBytes + tagBytes)),
          decipher.final(),
        ]).toString('utf8');
      } catch {
        throw new SealError();
      }
    },
  };
}
