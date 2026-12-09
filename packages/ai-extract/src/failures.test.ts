import Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';
import { failureOf } from './failures.ts';

describe('por qué falló', () => {
  it('un error de la API sin código es un pedido rechazado', () => {
    expect(failureOf(new Anthropic.APIError(undefined, undefined, 'x', undefined), false)).toBe(
      'bad-request',
    );
  });

  it('un corte del usuario es «timeout»', () => {
    expect(failureOf(new Anthropic.APIUserAbortError(), false)).toBe('timeout');
  });

  it('lo que no es de la API se vuelve a tirar', () => {
    const bug = new Error('un error del programa');
    expect(() => failureOf(bug, false)).toThrow(bug);
  });
});
