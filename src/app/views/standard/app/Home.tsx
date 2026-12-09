// Inicio (00 · pantalla 1), por ahora solo su encabezado: el logo, el nombre y el selector de día y
// noche arriba a la derecha (maqueta 3). Lo demás de Inicio llega con el marco (T014).
import { texts, useTheme } from '../../../modules/app/model.ts';
import { Logo } from '../ui/Logo.tsx';
import { ThemeSwitch } from '../ui/ThemeSwitch.tsx';
import './Home.css';

export function Home() {
  const { dark, chooseDark } = useTheme();
  return (
    <main aria-label={texts.home}>
      <header class="brand">
        <Logo />
        <h1>{texts.appName}</h1>
        <ThemeSwitch label={texts.darkTheme} dark={dark} onChange={chooseDark} />
      </header>
    </main>
  );
}
