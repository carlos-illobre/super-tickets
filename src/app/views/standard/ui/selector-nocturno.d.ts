// La etiqueta <selector-nocturno> en JSX (ADR-014): Preact le pasa `noche` como propiedad y escucha
// su evento `change`.
import type { SelectorNocturnoChangeEvent } from 'selector-nocturno';

declare module 'preact' {
  namespace JSX {
    interface IntrinsicElements {
      'selector-nocturno': {
        label?: string;
        noche?: boolean;
        onChange?: (event: SelectorNocturnoChangeEvent) => void;
      };
    }
  }
}
