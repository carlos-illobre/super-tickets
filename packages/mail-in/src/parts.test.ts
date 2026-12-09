import { describe, expect, it } from 'vitest';
import { kindOf, readParts } from './parts.ts';
import { bytesOf, composeMail } from './testing.ts';

const pdf = bytesOf('%PDF-1.4 un ticket');
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2]);
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]);
const webp = bytesOf('RIFF0000WEBPVP8 ');
const limits = { maxAttachments: 10, maxTextChars: 50_000 };
const base = { from: 'carlos@example.com', to: 'tickets@example.net' };

describe('las partes de un mail', () => {
  it('los adjuntos por sus primeros bytes, en orden, y el texto', async () => {
    const raw = composeMail({
      ...base,
      text: '  Hola  ',
      attachments: [
        { filename: 'a.pdf', contentType: 'application/octet-stream', bytes: pdf },
        { filename: 'logo.png', contentType: 'image/png', bytes: png },
        { filename: 'foto.jpg', contentType: 'image/jpeg', bytes: jpeg },
        { filename: 'x.webp', contentType: 'image/webp', bytes: webp },
        { filename: 'nota.doc', contentType: 'application/msword', bytes: bytesOf('PK no sirve') },
      ],
    });
    const parts = await readParts(bytesOf(raw), limits);
    expect(parts.attachments.map((each) => each.kind)).toEqual(['pdf', 'png', 'jpeg', 'webp']);
    expect(parts.attachments[0]?.bytes).toEqual(pdf);
    expect(parts.text).toBe('Hola');
  });

  it('el HTML pasa a texto; el texto se corta en el tope; los adjuntos de más no se abren', async () => {
    const html = composeMail({ ...base, html: '<p>Leche <b>$ 1.000,00</b></p>' });
    expect((await readParts(bytesOf(html), limits)).text).toBe('Leche $ 1.000,00');
    const many = composeMail({
      ...base,
      text: 'x'.repeat(100),
      attachments: Array.from({ length: 3 }, (_, at) => ({
        filename: `${at}.pdf`,
        contentType: 'application/pdf',
        bytes: pdf,
      })),
    });
    const parts = await readParts(bytesOf(many), { maxAttachments: 2, maxTextChars: 10 });
    expect(parts.attachments).toHaveLength(2);
    expect(parts.text).toBe('x'.repeat(10));
  });

  it('un mail sin cuerpo no tiene texto', async () => {
    const parts = await readParts(bytesOf('From: a@b.c\r\nTo: d@e.f\r\n\r\n'), limits);
    expect(parts).toEqual({ attachments: [], text: '' });
  });

  it('un mail armado sin texto ni adjuntos', async () => {
    expect((await readParts(bytesOf(composeMail(base)), limits)).text).toBe('');
  });

  it('un RIFF que no es WebP no sirve', () => {
    expect(kindOf(bytesOf('RIFF0000WAVE'))).toBeNull();
  });
});
