// El dibujo del ticket de la maqueta 3, con la cámara: en Inicio la primera vez y en Compras vacía.
import './TicketArt.css';

export const TicketArt = () => (
  <svg class="art ticket-art" viewBox="0 0 96 96" aria-hidden="true">
    <path class="paper" d="M28 12h40v72l-6.7-5-6.6 5-6.7-5-6.7 5-6.6-5L28 84z" />
    <path d="M38 30h20M38 42h20M38 54h12" />
    <circle class="lens" cx="70" cy="68" r="14" />
    <path d="M63 64h3l1.5-2.5h5L74 64h3v9H63z" />
    <circle cx="70" cy="68.5" r="2.5" />
  </svg>
);
