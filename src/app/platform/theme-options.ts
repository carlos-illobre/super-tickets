// Cómo usa Supermercado el tema (ADR-014): la clave del dispositivo, el atributo de <html> y el color
// de la barra del sistema en cada tema, que es el fondo de la maqueta 2. Lo usan el armado (el
// script de antes de pintar) y la aplicación abierta.
import type { ThemeOptions } from '@carlos-illobre/theme';

export const themeOptions: ThemeOptions = {
  key: 'supermercado.theme',
  attribute: 'data-theme',
  colors: { light: '#fafaf7', dark: '#0d0d0d' },
};
