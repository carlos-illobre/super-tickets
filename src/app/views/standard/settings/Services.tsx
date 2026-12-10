// Los servicios en Configuración (08 · pantalla 1, R7; maqueta 3): la IA y los tickets por mail, cada
// uno con de dónde sale cada dato y las claves solo por cómo terminan; se tocan para abrir su hoja si
// se puede guardar desde acá. Debajo, la línea de la huella o el paso que falta en el servidor.
import type { ServiceRow, ServicesModel } from '../../../modules/settings/services/model.ts';
import { Icon } from '../ui/Icon.tsx';
import { GoogleConfirm, ServiceSheet } from './ServiceSheet.tsx';
import './Services.css';

const icons = { ai: 'key', mail: 'mail' } as const;

const Inner = ({ row }: { row: ServiceRow }) => (
  <>
    <span class="lead">
      <Icon name={icons[row.kind]} />
    </span>
    <span class="main">
      <b>{row.title}</b>
      {row.lines.map((line) => (
        <small key={line.text} class={line.warn ? 'warn' : undefined}>
          {line.text}
        </small>
      ))}
    </span>
  </>
);

const Row = ({ row, model }: { row: ServiceRow; model: ServicesModel }) =>
  model.canOpen ? (
    <button type="button" class="row service" onClick={() => model.open(row.kind)}>
      <Inner row={row} />
      <Icon name="chev" class="chev" />
    </button>
  ) : (
    <div class="row service">
      <Inner row={row} />
    </div>
  );

export const Services = ({ model }: { model: ServicesModel }) => (
  <>
    <div class="list services">
      {model.rows.map((row) => (
        <Row key={row.kind} row={row} model={model} />
      ))}
    </div>
    <p class="settings-hint">{model.hint}</p>
    {model.sheet && <ServiceSheet sheet={model.sheet} />}
    {model.confirm && <GoogleConfirm model={model.confirm} />}
  </>
);
