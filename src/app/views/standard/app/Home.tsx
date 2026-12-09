// Inicio (00 · pantalla 1; maqueta 3): el logo, el nombre y el selector de día y noche arriba; la
// primera vez, «Sacale una foto a tu primer ticket». «Cargar ticket», el gasto del mes, los tickets
// en curso y la dirección para reenviarlos por mail llegan con sus entregas.
import { texts, useHome, useTheme } from '../../../modules/app/model.ts';
import { Logo } from '../ui/Logo.tsx';
import { ThemeSwitch } from '../ui/ThemeSwitch.tsx';
import './Home.css';

// El dibujo del ticket de la maqueta 3, con la cámara.
const TicketArt = () => (
  <svg class="art" viewBox="0 0 96 96" aria-hidden="true">
    <path class="paper" d="M28 12h40v72l-6.7-5-6.6 5-6.7-5-6.7 5-6.6-5L28 84z" />
    <path d="M38 30h20M38 42h20M38 54h12" />
    <circle class="lens" cx="70" cy="68" r="14" />
    <path d="M63 64h3l1.5-2.5h5L74 64h3v9H63z" />
    <circle cx="70" cy="68.5" r="2.5" />
  </svg>
);

function HomeBody() {
  const home = useHome();
  if (home.state === 'loading')
    return <div class="card home-skeleton" role="status" aria-label={texts.loading} />;
  if (home.state === 'failed')
    return (
      <div class="card home-failed">
        <p class="err">{texts.homeFailed}</p>
        <button type="button" class="btn small" onClick={home.retry}>
          {texts.retry}
        </button>
      </div>
    );
  return home.firstTime ? (
    <div class="card first-ticket">
      <TicketArt />
      <p>{texts.firstTicket}</p>
    </div>
  ) : null;
}

export function Home() {
  const { dark, chooseDark } = useTheme();
  return (
    <main aria-label={texts.home}>
      <header class="brand">
        <Logo />
        <h1>{texts.appName}</h1>
        <ThemeSwitch label={texts.darkTheme} dark={dark} onChange={chooseDark} />
      </header>
      <HomeBody />
    </main>
  );
}
