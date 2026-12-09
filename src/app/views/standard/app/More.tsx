// Más (00 · pantalla 2; maqueta 3): Configuración y «Salir»; Comercios y Exportar llegan con sus
// pantallas.
import { texts, useMore } from '../../../modules/app/model.ts';
import { Icon } from '../ui/Icon.tsx';
import '../ui/List.css';

export function More() {
  const more = useMore();
  return (
    <main aria-label={texts.more}>
      <h1 class="screen-title">{texts.more}</h1>
      <div class="list">
        <button type="button" class="row" onClick={more.openSettings}>
          <span class="lead">
            <Icon name="gear" />
          </span>
          <span class="main">
            <b>{texts.settings}</b>
            <small>{texts.settingsSummary}</small>
          </span>
          <Icon name="chev" class="chev" />
        </button>
      </div>
      <div class="list">
        <button type="button" class="row" onClick={more.signOut}>
          <span class="lead quiet">
            <Icon name="out" />
          </span>
          <span class="main">
            <b>{texts.signOut}</b>
          </span>
        </button>
      </div>
    </main>
  );
}
