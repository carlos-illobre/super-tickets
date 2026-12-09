// Lo que se dicen la aplicación y el marco del botón de Google (ADR-012). El botón vive en su propia
// página (google-button.html) porque es la única que necesita lo de Google en su política de
// contenido: la aplicación sigue estricta. Las dos son del mismo origen y cada una escucha solo a la
// otra.

// `forgetChoice`: después de «Salir», Google vuelve a pedir que se elija la cuenta.
export type ShowGoogle = {
  clientId: string;
  nonce: string;
  width: number;
  theme: 'filled_blue' | 'filled_black' | 'outline';
  forgetChoice: boolean;
};

export type ToFrame = { type: 'show' } & ShowGoogle;
export type FromFrame =
  | { type: 'ready' }
  | { type: 'drawn' }
  | { type: 'failed' }
  | { type: 'credential'; credential: string };

// Si el mensaje viene de `from` y de este mismo origen, su contenido.
export function messageFrom<T>(event: MessageEvent, from: unknown): T | undefined {
  return event.origin === location.origin && event.source === from ? (event.data as T) : undefined;
}
