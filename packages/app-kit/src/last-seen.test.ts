// Lo último que se vio: una pantalla que se vuelve a abrir sin datos muestra lo que se vio con su
// clave, y al salir se olvida.
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { describe, expect, it } from 'vitest';
import { createLastSeen } from './last-seen.ts';

describe('lo último que se vio', () => {
  it('se muestra cuando no hay datos de ahora, solo con su clave, hasta que se olvida', async () => {
    const lastSeen = createLastSeen();
    const Show = ({ id, data }: { id: string; data?: string | undefined }) =>
      h('p', null, lastSeen.useLastSeen(id, data) ?? 'nada');
    const place = document.createElement('div');
    const show = (id: string, data?: string) =>
      act(() => render(h(Show, { id, data, key: id }), place));
    await show('a', 'uno');
    expect(place.textContent).toBe('uno');
    await show('b');
    expect(place.textContent).toBe('nada');
    await show('a');
    expect(place.textContent).toBe('uno');
    lastSeen.clear();
    await show('c');
    await show('a');
    expect(place.textContent).toBe('nada');
    render(null, place);
  });
});
