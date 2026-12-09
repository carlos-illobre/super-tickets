// Qué dice ser un archivo por sus primeros bytes: una JPEG, una PNG, una WebP, un PDF u otra cosa.
// Es solo la primera mirada: quien lo abre mira de nuevo que el formato sea este.
export type Sniffed = 'jpeg' | 'png' | 'webp' | 'pdf' | 'other';

const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const ascii = (bytes: Uint8Array, from: number, to: number) =>
  String.fromCharCode(...bytes.subarray(from, to));
const startsWith = (bytes: Uint8Array, start: number[]) =>
  start.every((byte, at) => bytes[at] === byte);

export function sniff(bytes: Uint8Array): Sniffed {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return 'jpeg';
  if (startsWith(bytes, png)) return 'png';
  if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 12) === 'WEBP') return 'webp';
  if (ascii(bytes, 0, 5) === '%PDF-') return 'pdf';
  return 'other';
}
