// El tema de la aplicación abierta (ADR-014): uno solo para todas las pantallas, así el selector del
// marco y el de Configuración se mueven juntos (08 · E12). Arranca con el que puso el script de antes
// de pintar.
import { createThemeStore } from '@carlos-illobre/theme';
import { themeOptions } from './theme-options.ts';

export const theme = createThemeStore(themeOptions);
