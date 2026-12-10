// Las partes de un mail ya verificado (ADR-013 de Super Tickets), con mailparser y con topes: sus
// adjuntos PDF e imágenes (el tipo se mira por los primeros bytes, no por lo que dice el mail) y su
// texto, o el HTML pasado a texto sin cargar nada de afuera. Qué es un ticket lo decide quien lo usa.
import { simpleParser } from 'mailparser';

export type AttachmentKind = 'pdf' | 'jpeg' | 'png' | 'webp';
export type Attachment = { kind: AttachmentKind; bytes: Uint8Array };
export type MailParts = { attachments: Attachment[]; text: string };

export type PartsLimits = {
  // Cuántos adjuntos se miran, en el orden del mail; los demás no se abren.
  maxAttachments: number;
  // El texto se corta en este largo.
  maxTextChars: number;
};

const startsWith = (bytes: Uint8Array, prefix: number[], at = 0) =>
  prefix.every((byte, index) => bytes[at + index] === byte);
const ascii = (text: string) => [...text].map((char) => char.charCodeAt(0));

// El tipo de un adjunto por sus primeros bytes, o nada si no es uno de los que sirven.
export function kindOf(bytes: Uint8Array): AttachmentKind | null {
  if (startsWith(bytes, ascii('%PDF-'))) return 'pdf';
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return 'jpeg';
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47])) return 'png';
  if (startsWith(bytes, ascii('RIFF')) && startsWith(bytes, ascii('WEBP'), 8)) return 'webp';
  return null;
}

export async function readParts(raw: Uint8Array, limits: PartsLimits): Promise<MailParts> {
  const mail = await simpleParser(Buffer.from(raw), {
    skipImageLinks: true,
    skipTextToHtml: true,
    skipTextLinks: true,
  });
  const attachments = mail.attachments.slice(0, limits.maxAttachments).flatMap((attachment) => {
    const bytes = new Uint8Array(attachment.content);
    const kind = kindOf(bytes);
    return kind === null ? [] : [{ kind, bytes }];
  });
  const text = (mail.text ?? '').trim().slice(0, limits.maxTextChars);
  return { attachments, text };
}
