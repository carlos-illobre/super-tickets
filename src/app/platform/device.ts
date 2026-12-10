// Este dispositivo: su identificador, que se inventa la primera vez y queda guardado (elige qué
// ofrecer al entrar, no prueba nada: ADR-012), si es un celular y cómo se llama, para la lista de
// celulares con la huella.
const key = 'super-tickets.device-id';

export function deviceId(): string {
  const stored = localStorage.getItem(key);
  if (stored) return stored;
  const id = crypto.randomUUID();
  localStorage.setItem(key, id);
  return id;
}

// Un celular se toca con el dedo; la computadora, con el mouse.
export const isPhone = (): boolean => matchMedia('(pointer: coarse)').matches;

type WithModel = {
  userAgentData?: { getHighEntropyValues(hints: string[]): Promise<{ model?: string }> };
};

// El modelo, si el navegador lo dice (Chrome en Android); si no, de qué tipo es.
export async function deviceName(): Promise<string> {
  const model = await (navigator as WithModel).userAgentData
    ?.getHighEntropyValues(['model'])
    .then((values) => values.model?.trim())
    .catch(() => undefined);
  if (model) return model;
  if (/iPhone/.test(navigator.userAgent)) return 'iPhone';
  return /Android/.test(navigator.userAgent) ? 'Android' : 'Celular';
}
