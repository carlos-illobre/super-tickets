// El candado de los 5 minutos (01 · R3.2, R3.3): si la aplicación estuvo oculta más que eso (otra
// aplicación, la pantalla apagada), al volver se pide entrar de nuevo. La dirección no cambia, así
// que después de entrar se sigue en la misma pantalla, con lo que tenía.
import { appSettings } from '../platform/settings.ts';
import { leave, signedIn } from './session.ts';

let hiddenAt: number | undefined;

function onVisibility(): void {
  if (document.visibilityState === 'hidden') {
    hiddenAt = Date.now();
    return;
  }
  const away = hiddenAt === undefined ? 0 : Date.now() - hiddenAt;
  hiddenAt = undefined;
  if (signedIn.get() && away > appSettings.lockAfterMs) leave();
}

document.addEventListener('visibilitychange', onVisibility);
