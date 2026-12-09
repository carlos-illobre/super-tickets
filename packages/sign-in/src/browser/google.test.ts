// El botón de Google en su marco y lo que se dicen con la aplicación (ADR-012): solo se escuchan
// entre ellos, el script de Google se baja recién al mostrarlo y, sin Google, avisa que no se pudo.
// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { googleScriptUrl, showGoogleButton } from './button.ts';
import { connectGoogleFrame } from './connect.ts';
import { startGoogleFrame } from './frame.ts';

const show = {
  clientId: 'cliente',
  nonce: 'n1',
  width: 300,
  theme: 'outline' as const,
  forgetChoice: false,
};

const from = (source: unknown, data: unknown, origin = location.origin) =>
  dispatchEvent(new MessageEvent('message', { data, origin, source: source as Window }));

function fakeGoogle() {
  const id = {
    initialize: vi.fn(),
    renderButton: vi.fn(),
    disableAutoSelect: vi.fn(),
  };
  (globalThis as { google?: unknown }).google = { accounts: { id } };
  return id;
}

// El script de Google «carga» (o no) apenas se agrega a la página.
function scriptLoads(ok: boolean) {
  return vi.spyOn(document.head, 'append').mockImplementation((node) => {
    const script = node as HTMLScriptElement;
    expect(script.src).toBe(googleScriptUrl);
    const handler = ok ? script.onload : script.onerror;
    (handler as (event: Event) => void)(new Event(ok ? 'load' : 'error'));
  });
}

afterEach(() => {
  vi.restoreAllMocks();
  delete (globalThis as { google?: unknown }).google;
  document.getElementById('googleidentityservice')?.remove();
});

describe('la aplicación y el marco', () => {
  it('le manda qué dibujar recién cuando el marco está listo, y escucha solo al marco', () => {
    const postMessage = vi.fn();
    const frame = { contentWindow: { postMessage } } as unknown as HTMLIFrameElement;
    const events = { drawn: vi.fn(), failed: vi.fn(), credential: vi.fn() };
    const connection = connectGoogleFrame(frame, events);
    connection.show(show);
    expect(postMessage).not.toHaveBeenCalled();
    from(frame.contentWindow, { type: 'ready' });
    expect(postMessage).toHaveBeenCalledWith({ type: 'show', ...show }, location.origin);
    connection.show({ ...show, nonce: 'n2' });
    expect(postMessage).toHaveBeenLastCalledWith(
      { type: 'show', ...show, nonce: 'n2' },
      location.origin,
    );
    from(frame.contentWindow, { type: 'drawn' });
    from(frame.contentWindow, { type: 'failed' });
    from(frame.contentWindow, { type: 'credential', credential: 'pase' });
    from(window, { type: 'credential', credential: 'de otro' });
    from(
      frame.contentWindow,
      { type: 'credential', credential: 'de afuera' },
      'https://otro.example',
    );
    expect(events.drawn).toHaveBeenCalledOnce();
    expect(events.failed).toHaveBeenCalledOnce();
    expect(events.credential.mock.calls).toEqual([['pase']]);
    connection.stop();
    from(frame.contentWindow, { type: 'drawn' });
    expect(events.drawn).toHaveBeenCalledOnce();
  });

  it('un marco listo sin nada para dibujar espera', () => {
    const postMessage = vi.fn();
    const frame = { contentWindow: { postMessage } } as unknown as HTMLIFrameElement;
    const connection = connectGoogleFrame(frame, {
      drawn: vi.fn(),
      failed: vi.fn(),
      credential: vi.fn(),
    });
    from(frame.contentWindow, { type: 'ready' });
    expect(postMessage).not.toHaveBeenCalled();
    connection.stop();
  });
});

describe('el marco', () => {
  it('sin Google (sin conexión) avisa que no pudo dibujarlo', async () => {
    const app = { postMessage: vi.fn() };
    scriptLoads(false);
    startGoogleFrame(document.body, app as unknown as Window);
    expect(app.postMessage).toHaveBeenCalledWith({ type: 'ready' }, location.origin);
    from(app, { type: 'otro' });
    from(app, { type: 'show', ...show });
    await vi.waitFor(() =>
      expect(app.postMessage).toHaveBeenLastCalledWith({ type: 'failed' }, location.origin),
    );
  });

  it('dibuja el botón de Google y le pasa el pase a la aplicación', async () => {
    const app = { postMessage: vi.fn() };
    const google = fakeGoogle();
    scriptLoads(true);
    startGoogleFrame(document.body, app as unknown as Window);
    from(app, { type: 'show', ...show, forgetChoice: true });
    await vi.waitFor(() =>
      expect(app.postMessage).toHaveBeenLastCalledWith({ type: 'drawn' }, location.origin),
    );
    expect(google.disableAutoSelect).toHaveBeenCalled();
    expect(google.initialize).toHaveBeenCalledWith(
      expect.objectContaining({ client_id: 'cliente', nonce: 'n1', ux_mode: 'popup' }),
    );
    expect(google.renderButton).toHaveBeenCalledWith(
      document.body,
      expect.objectContaining({ theme: 'outline', width: 300 }),
    );
    google.initialize.mock.calls[0]?.[0].callback({ credential: 'pase' });
    expect(app.postMessage).toHaveBeenLastCalledWith(
      { type: 'credential', credential: 'pase' },
      location.origin,
    );
  });

  it('espera los estilos de Google, o un rato si no llegan', async () => {
    const google = fakeGoogle();
    const styles = document.createElement('link');
    styles.id = 'googleidentityservice';
    document.head.appendChild(styles);
    const place = document.createElement('div');
    const drawn = showGoogleButton(place, show, vi.fn(), 60_000);
    await vi.waitFor(() => expect(google.renderButton).toHaveBeenCalled());
    styles.dispatchEvent(new Event('load'));
    expect(await drawn).toBe(true);
    const failed = showGoogleButton(place, show, vi.fn(), 60_000);
    await vi.waitFor(() => expect(google.renderButton).toHaveBeenCalledTimes(2));
    styles.dispatchEvent(new Event('error'));
    expect(await failed).toBe(true);
    expect(await showGoogleButton(place, show, vi.fn(), 1)).toBe(true);
  });

  it('con el script cargado pero sin Google, no lo dibuja', async () => {
    expect(await showGoogleButton(document.body, show, vi.fn())).toBe(false);
  });
});
