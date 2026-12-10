// Cómo usa Super Tickets el tema (ADR-014): la clave del dispositivo, el atributo de <html> y el color
// de la barra del sistema en cada tema, que es el fondo de la maqueta 3. Lo usan el armado (el
// script de antes de pintar) y la aplicación abierta.
import type { ThemeOptions } from '@carlos-illobre/theme';

export const themeOptions: ThemeOptions = {
  key: 'super-tickets.theme',
  attribute: 'data-theme',
  colors: { light: '#ffffff', dark: '#27262c' },
};
