// El selector de día y noche (00 · R1.6; maqueta 3): el componente <selector-nocturno> de Carlos,
// que solo muestra y avisa. Mide 110 × 44 px.
import 'selector-nocturno';
import './ThemeSwitch.css';

type Props = { label: string; dark: boolean; onChange(dark: boolean): void };

export const ThemeSwitch = ({ label, dark, onChange }: Props) => (
  <selector-nocturno
    label={label}
    noche={dark}
    onChange={(event) => onChange(event.detail.noche)}
  />
);
