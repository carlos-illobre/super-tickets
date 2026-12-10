// Los íconos de la maqueta 3: trazos de 24 × 24 del color del texto. Solo adornan: el nombre de cada
// botón está en su texto.
import type { JSX } from 'preact';
import './Icon.css';

const paths = {
  home: ['M4 11.5 12 4l8 7.5', 'M6 10v9h12v-9'],
  receipt: ['M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21z', 'M9 8h6M9 12h6'],
  chart: ['M5 20V10M12 20V4M19 20v-7'],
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
  prev: ['M15 5l-7 7 7 7'],
  chev: ['M9 5l7 7-7 7'],
  mail: ['M3 7l9 6 9-6'],
  camera: ['M4 8h3l2-3h6l2 3h3v11H4z'],
  plus: ['M12 5v14M5 12h14'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  x: ['M6 6l12 12M18 6L6 18'],
  load: ['M12 3a9 9 0 1 0 9 9'],
  dup: ['M9 20h10V7'],
  img: ['M4 16l4.5-4.5 4 4 2.5-2.5 5 5'],
  zin: ['M16 16l4.5 4.5M11 8.5v5M8.5 11h5'],
  zout: ['M16 16l4.5 4.5M8.5 11h5'],
  pen: ['M4 20l1-4L16 5l3 3L8 19z'],
  trash: ['M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13'],
  tag: ['M3 12V4h8l10 10-8 8z'],
  search: ['M16 16l4.5 4.5'],
  down: ['M12 4v11M7 11l5 5 5-5M5 20h14'],
  copy: ['M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3'],
  link: ['M9 7H6a5 5 0 0 0 0 10h3M15 7h3a5 5 0 0 1 0 10h-3M8 12h8'],
  key: ['M11 12l9-9M16 7l3 3M19 4l2 2'],
  store: [
    'M4 10l1.5-5h13L20 10',
    'M4 10a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 10',
    'M5.5 12.5V20h13v-7.5',
  ],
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
  camera: <circle cx="12" cy="13" r="3.5" />,
  dup: <rect x="4" y="4" width="11" height="14" rx="1.5" />,
  copy: <rect x="8" y="8" width="12" height="12" rx="2" />,
  img: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <circle cx="15" cy="9" r="1.3" />
    </>
  ),
  zin: <circle cx="11" cy="11" r="6.5" />,
  zout: <circle cx="11" cy="11" r="6.5" />,
  tag: <circle cx="7.5" cy="8.5" r="1.3" />,
  search: <circle cx="11" cy="11" r="6.5" />,
  key: <circle cx="8" cy="15" r="4" />,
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
