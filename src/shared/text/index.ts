// Normalizar un texto para comparar y buscar (05 · R2.2; arquitectura, src/shared/text): sin
// mayúsculas, acentos, puntuación ni espacios de más, y con las abreviaturas comunes escritas
// enteras, así «Av. San Martín 546» y «Avenida San Martin 546» son la misma dirección.

const abbreviations: Record<string, string> = {
  av: 'avenida',
  avda: 'avenida',
  gral: 'general',
  dr: 'doctor',
  pje: 'pasaje',
};

export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, ' ')
    .trim()
    .split(' ')
    .map((word) => abbreviations[word] ?? word)
    .join(' ');
}
