// Los íconos de la maqueta 2: trazos de 24 × 24 del color del texto. Solo adornan: el nombre de cada
// botón está en su texto.
import type { JSX } from 'preact';
import './Icon.css';

const paths = {
  home: ['M4 11.5 12 4l8 7.5', 'M6 10v9h12v-9'],
  more: [],
  finger: [
    'M7 19c1-2 1.5-4 1.5-7a3.5 3.5 0 0 1 7 0c0 3-.3 5-1 7',
    'M12 12c0 3-.5 6-1.5 8',
    'M5 15c.4-1.3.5-2 .5-3a6.5 6.5 0 0 1 13 0c0 1.5 0 2.5-.2 4',
    'M8 4.5A8 8 0 0 1 16 4.5',
  ],
  alert: ['M12 4l9 16H3z', 'M12 10v4M12 17v.5'],
  off: [
    'M3 3l18 18M8.5 16a5 5 0 0 1 7 0M5 12.5a10 10 0 0 1 3-2M19 12.5a10 10 0 0 0-5-2.8M2 9a15 15 0 0 1 4-2.7M22 9a15 15 0 0 0-9-3.9',
  ],
  out: ['M10 4H5v16h5M14 8l4 4-4 4M9 12h9'],
  gear: [
    'M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1',
  ],
  phone: ['M11 18h2'],
  back: ['M15 5l-7 7 7 7'],
  chev: ['M9 5l7 7-7 7'],
  mail: ['M3 7l9 6 9-6'],
};

// Lo que no es un trazo: los círculos y rectángulos de algunos íconos.
const shapes: Partial<Record<IconName, JSX.Element>> = {
  more: (
    <>
      <circle cx="5" cy="12" r="1.4" />
      <circle cx="12" cy="12" r="1.4" />
      <circle cx="19" cy="12" r="1.4" />
    </>
  ),
  off: <circle cx="12" cy="19.5" r=".8" />,
  gear: <circle cx="12" cy="12" r="3" />,
  phone: <rect x="7" y="3" width="10" height="18" rx="2" />,
  mail: <rect x="3" y="5" width="18" height="14" rx="2" />,
};

export type IconName = keyof typeof paths;

export const Icon = ({ name, class: className = '' }: { name: IconName; class?: string }) => (
  <svg class={`icon ${className}`} viewBox="0 0 24 24" aria-hidden="true">
    {shapes[name]}
    {paths[name].map((d) => (
      <path key={d} d={d} />
    ))}
  </svg>
);
