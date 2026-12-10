import { describe, expect, it } from 'vitest';
import { headersOf } from './headers.ts';
import { bytesOf, composeMail, receivedBy, testSigner } from './testing.ts';
import { type VerifyOptions, verifyMail } from './verify.ts';

const owner = 'carlos@example.com';
const box = 'tickets@example.net';
const signer = testSigner('example.com');
const options = {
  sender: owner,
  recipient: box,
  receivedBy: 'mx.example.net',
  resolver: signer.resolver,
};
const mail = { from: `Carlos <${owner}>`, to: box, messageId: '<uno@example.com>', text: 'Hola' };

// Por qué no se acepta, o «ok».
async function reasonOf(raw: Uint8Array, with_: VerifyOptions) {
  const verdict = await verifyMail(raw, with_);
  return verdict.ok ? 'ok' : verdict.reason;
}

const delivered = async (raw: string, sign = signer.sign) =>
  bytesOf(receivedBy(await sign(raw), 'mx.example.net'));

describe('verificar el remitente', () => {
  it('acepta el mail de la dirección, firmado por su dominio, al buzón, que el receptor dio por bueno', async () => {
    const verdict = await verifyMail(await delivered(composeMail(mail)), options);
    expect(verdict).toEqual({ ok: true, from: owner, messageId: '<uno@example.com>' });
  });

  it('sin mayúsculas: el remitente y el buzón valen igual escritos distinto', async () => {
    const raw = composeMail({ ...mail, from: 'CARLOS@Example.com', to: 'Tickets@Example.NET' });
    const verdict = await verifyMail(await delivered(raw), options);
    expect(verdict.ok).toBe(true);
  });

  it('el buzón en el Cc firmado también vale; sin Message-ID, nulo', async () => {
    const raw = composeMail({ ...mail, to: 'otra@example.org', cc: box }).replace(
      /Message-ID: .*\r\n/,
      '',
    );
    expect(await verifyMail(await delivered(raw), options)).toEqual({
      ok: true,
      from: owner,
      messageId: null,
    });
  });

  it('un firmante padre del dominio del remitente alinea', async () => {
    const sub = { ...options, sender: 'carlos@mail.example.com' };
    const raw = composeMail({ ...mail, from: 'carlos@mail.example.com' });
    expect((await verifyMail(await delivered(raw), sub)).ok).toBe(true);
  });

  it('otro remitente, dos remitentes o ninguno: «sender»', async () => {
    const other = composeMail({ ...mail, from: 'otro@example.com' });
    expect(await verifyMail(await delivered(other), options)).toEqual({
      ok: false,
      from: 'otro@example.com',
      reason: 'sender',
    });
    const two = composeMail({ ...mail, from: `${owner}, otro@example.com` });
    expect(await reasonOf(await delivered(two), options)).toBe('sender');
    const none = composeMail({ ...mail, from: 'Nadie' });
    expect(await verifyMail(bytesOf(none), options)).toEqual({
      ok: false,
      from: null,
      reason: 'sender',
    });
  });

  it('si el receptor no dice dmarc=pass, o lo dice otro que el receptor, o no dice nada: «receiver»', async () => {
    const raw = await signer.sign(composeMail(mail));
    for (const each of [
      receivedBy(raw, 'mx.example.net', 'fail'),
      receivedBy(raw, 'otro.example.org'),
      // Una que trae el mail, debajo de la del receptor, no cuenta.
      `Authentication-Results: falso; dmarc=none\r\nAuthentication-Results: mx.example.net; dmarc=pass\r\n${raw}`,
      raw,
    ])
      expect(await reasonOf(bytesOf(each), options)).toBe('receiver');
  });

  it('sin firma, firmado por otro dominio, sin cubrir el To o con l=: «signature»', async () => {
    const raw = composeMail(mail);
    const cases = [
      bytesOf(receivedBy(raw, 'mx.example.net')),
      await delivered(raw, (each) => signer.sign(each, { domain: 'otro.com' })),
      await delivered(raw, (each) => signer.sign(each, { headers: ['From', 'Subject'] })),
      await delivered(raw, (each) => signer.sign(each, { bodyLength: 2 })),
    ];
    for (const each of cases) expect(await reasonOf(each, options)).toBe('signature');
    const com = testSigner('com');
    const signedByCom = await delivered(raw, (each) => com.sign(each));
    expect(await reasonOf(signedByCom, { ...options, resolver: com.resolver })).toBe('signature');
  });

  it('una firma que no da (el cuerpo cambió después de firmar): «signature»', async () => {
    const signed = await signer.sign(composeMail(mail));
    const tampered = receivedBy(signed.replace('Hola', 'Chau'), 'mx.example.net');
    expect(await reasonOf(bytesOf(tampered), options)).toBe('signature');
  });

  it('un mail viejo de Carlos a otra persona, reenviado al buzón: «recipient»', async () => {
    const raw = composeMail({ ...mail, to: 'amigo@example.org' });
    expect(await reasonOf(await delivered(raw), options)).toBe('recipient');
  });

  it('sin el DNS armado, busca la llave en el de verdad y no la encuentra', async () => {
    const { resolver: _, ...real } = options;
    const raw = await delivered(composeMail({ ...mail, from: 'carlos@super-tickets.invalid' }));
    expect(await reasonOf(raw, { ...real, sender: 'carlos@super-tickets.invalid' })).toBe(
      'signature',
    );
  });
});

describe('las cabeceras', () => {
  it('se despliegan, en minúsculas; sin cuerpo, todo es cabecera; las líneas sin nombre no cuentan', () => {
    expect(headersOf(bytesOf('From: a@b.c\r\nSubject: uno\r\n dos\r\nbasura'))).toEqual([
      { name: 'from', value: 'a@b.c' },
      { name: 'subject', value: 'uno dos' },
    ]);
  });
});
