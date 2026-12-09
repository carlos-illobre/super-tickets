// Lo que cada aplicación le dice al tema: dónde lo recuerda, en qué atributo de <html> lo pone y el
// color de la barra del sistema en cada tema.
export type Theme = 'light' | 'dark';

export type ThemeOptions = {
  // La clave de localStorage donde queda la elección del dispositivo.
  key: string;
  // El atributo de <html> que leen los estilos (`data-theme`).
  attribute: string;
  // El color de <meta name="theme-color"> en cada tema: el fondo de la aplicación.
  colors: Record<Theme, string>;
};
