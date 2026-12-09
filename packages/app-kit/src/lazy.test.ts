// Lo que se baja recién al usarlo: llega y se muestra; si no se puede bajar con red, se pide la
// versión nueva; sin red, lo dice.
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createLazy } from './lazy.ts';

afterEach(() => vi.unstubAllGlobals());

async function shown(load: () => Promise<string>, onLine: boolean) {
  vi.stubGlobal('navigator', { onLine });
  const asked: boolean[] = [];
  const useLazy = createLazy({ set: (value) => void asked.push(value) });
  const Show = () => h('p', null, useLazy(load) ?? 'bajando');
  const place = document.createElement('div');
  await act(async () => {
    render(h(Show, null), place);
    await Promise.resolve();
  });
  await act(() => Promise.resolve());
  const text = place.textContent;
  render(null, place);
  return { text, asked };
}

describe('lo que se baja al usarlo', () => {
  it('llega y se muestra', async () => {
    expect((await shown(async () => 'pantalla', true)).text).toBe('pantalla');
  });

  it('si no baja con red, pide la versión nueva; sin red, dice offline', async () => {
    const failing = () => Promise.reject(new Error('no está'));
    expect(await shown(failing, true)).toEqual({ text: 'bajando', asked: [true] });
    expect(await shown(failing, false)).toEqual({ text: 'offline', asked: [] });
  });
});
