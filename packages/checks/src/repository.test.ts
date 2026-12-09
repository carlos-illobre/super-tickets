import { describe, expect, it } from 'vitest';
import { findUnexplainedExclusions } from './coverage-list.ts';
import { findPhotoMetadata } from './photos.ts';
import { project } from './testing.ts';

// Un JPEG mínimo: SOI, los segmentos dados (marcador y contenido) y el comienzo de la imagen.
const jpeg = (...segments: [number, number[]][]) =>
  Uint8Array.from([
    0xff,
    0xd8,
    ...segments.flatMap(([marker, data]) => [0xff, marker, 0, data.length + 2, ...data]),
    ...[0xff, 0xda, 0, 2, 0xe1],
  ]);

// Un PNG mínimo con los bloques dados (sin datos ni CRC verdadero: el control no los mira).
const png = (...chunks: string[]) =>
  Uint8Array.from([
    ...[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    ...chunks.flatMap((type) => [0, 0, 0, 0, ...Buffer.from(type), 0, 0, 0, 0]),
  ]);

describe('findPhotoMetadata', () => {
  it('avisa las fotos con datos de la cámara; las limpias no', () => {
    const root = project({
      'photos/clean.jpg': jpeg([0xe0, [1, 2]], [0xdb, [3]]),
      'photos/exif.jpg': jpeg([0xe0, [1]], [0xe1, [0x45, 0x78]]),
      'photos/iptc.JPEG': jpeg([0xed, [1]]),
      'photos/broken.jpg': Uint8Array.from([0xff, 0xd8, 0x00]),
      'photos/odd.jpg': Uint8Array.from([0xff, 0xd8, 0, 0, 0, 0]),
      'photos/clean.png': png('IHDR', 'IDAT', 'IEND'),
      'photos/text.png': png('IHDR', 'tEXt', 'IEND'),
      'photos/clean.webp': Buffer.from('RIFF....WEBPVP8 '),
      'photos/xmp.webp': Buffer.from('RIFF....WEBPVP8XXMP '),
      'photos/notes.txt': 'EXIF',
    });
    const problem = (name: string) =>
      `photos/${name}: lleva datos internos de la foto (EXIF, ubicación o modelo); sacáselos`;
    expect(findPhotoMetadata(root, 'photos').sort()).toEqual(
      ['exif.jpg', 'iptc.JPEG', 'text.png', 'xmp.webp'].map(problem).sort(),
    );
    expect(findPhotoMetadata(root, 'missing')).toEqual([]);
  });
});

describe('findUnexplainedExclusions', () => {
  const config = (lines: string[]) =>
    [
      'export default {',
      '  test: {',
      '    coverage: {',
      '      exclude: [',
      ...lines,
      '      ],',
      '    },',
      '  },',
      '};',
    ].join('\n');

  it('cada archivo fuera de la cobertura existe y dice por qué; los patrones no', () => {
    const root = project({
      'src/main.ts': '',
      'src/sw.ts': '',
      'src/other.ts': '',
      'vitest.config.ts': config([
        '        // Solo arranca.',
        "        'src/main.ts',",
        "        'src/sw.ts', // Lo corre el navegador.",
        "        'src/other.ts',",
        "        'src/gone.ts', // Ya no está.",
        "        '**/*.test.ts',",
      ]),
    });
    expect(findUnexplainedExclusions(root, 'vitest.config.ts')).toEqual([
      'vitest.config.ts: src/other.ts queda fuera de la cobertura sin decir por qué',
      'vitest.config.ts: src/gone.ts no existe; sacalo de la lista',
    ]);
  });

  it('sin lista de exclusiones no hay nada que mirar', () => {
    const root = project({ 'a.ts': 'export default { test: {} };' });
    expect(findUnexplainedExclusions(root, 'a.ts')).toEqual([]);
  });

  it('la primera de la lista también tiene que decir por qué', () => {
    const root = project({
      'src/main.ts': '',
      'vitest.config.ts': config(["        'src/main.ts',"]),
    });
    expect(findUnexplainedExclusions(root, 'vitest.config.ts')).toEqual([
      'vitest.config.ts: src/main.ts queda fuera de la cobertura sin decir por qué',
    ]);
  });
});
