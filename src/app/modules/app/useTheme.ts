// El modelo del selector de día y noche (00 · R1.6): si se ve de noche y elegir el tema, que queda
// guardado en el dispositivo. Se pone al día cuando otro selector lo cambia.
import { useEffect, useState } from 'preact/hooks';
import { theme } from '../../platform/theme.ts';

export type ThemeModel = { dark: boolean; chooseDark(dark: boolean): void };

export function useTheme(): ThemeModel {
  const [current, setCurrent] = useState(theme.current());
  useEffect(() => theme.subscribe(setCurrent), []);
  return {
    dark: current === 'dark',
    chooseDark: (dark) => theme.choose(dark ? 'dark' : 'light'),
  };
}
