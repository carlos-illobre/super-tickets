// Inicio (00 · pantalla 1; maqueta 3): el logo, el nombre y el selector de día y noche arriba;
// «Cargar ticket», grande, apagado sin conexión (R2.1); la primera vez, «Sacale una foto a tu primer
// ticket»; debajo, los tickets en curso (03 · pantalla 2). El gasto del mes y la dirección para
// reenviarlos por mail llegan con sus entregas.
import { type HomeModel, texts, useHome, useTheme } from '../../../modules/app/model.ts';
import { PendingReceipts } from '../receipt-upload/PendingReceipts.tsx';
import { UploadButton } from '../receipt-upload/UploadButton.tsx';
import { Logo } from '../ui/Logo.tsx';
import { ThemeSwitch } from '../ui/ThemeSwitch.tsx';
import { TicketArt } from './TicketArt.tsx';
import './Home.css';

function HomeBody({ home }: { home: HomeModel }) {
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
  const home = useHome();
  return (
    <main aria-label={texts.home}>
      <header class="brand">
        <Logo />
        <h1>{texts.appName}</h1>
        <ThemeSwitch label={texts.darkTheme} dark={dark} onChange={chooseDark} />
      </header>
      <UploadButton canUpload={home.canUpload} upload={home.upload} big />
      <HomeBody home={home} />
      {home.state === 'loading' ? null : <PendingReceipts />}
    </main>
  );
}
