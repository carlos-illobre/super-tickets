import { existsSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import setup from './template.ts';

describe('la plantilla de PGlite', () => {
  it('deja una base vacía en un archivo, se la da a las pruebas y la borra al terminar', () => {
    let path = '';
    const teardown = setup({ provide: (_, value) => (path = value) });
    expect(statSync(path).size).toBeGreaterThan(0);
    teardown();
    expect(existsSync(path)).toBe(false);
  });
});
