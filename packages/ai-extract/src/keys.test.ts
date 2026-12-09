import { describe, expect, it } from 'vitest';
import { createKeyWatcher } from './keys.ts';

function watch(chunks: string[]) {
  const keys: string[] = [];
  const watcher = createKeyWatcher((key) => keys.push(key));
  for (const chunk of chunks) watcher.push(chunk);
  return keys;
}

describe('las claves de primer nivel', () => {
  it('avisa cada clave cuando llega su «:», aunque venga partida', () => {
    expect(watch(['{"sto', 're": "Di', 'arco", "li', 'nes"', ' : [', '], "total": 1}'])).toEqual([
      'store',
      'lines',
      'total',
    ]);
  });

  it('no avisa las claves de adentro ni los textos que parecen claves', () => {
    const json =
      '{"lines": [{"name": "x", "y": {"z": 1}}], "note": "a\\"b: c", "after": ["k", ":"]}';
    expect(watch([json])).toEqual(['lines', 'note', 'after']);
  });

  it('avisa cada clave una sola vez', () => {
    expect(watch(['{"a": 1, "a": 2}'])).toEqual(['a']);
  });

  it('un texto con barra invertida no se confunde con el fin', () => {
    expect(watch(['{"a\\\\": 1, "b": 2}'])).toEqual(['a\\', 'b']);
  });
});
