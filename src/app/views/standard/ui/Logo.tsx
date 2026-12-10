// El logo de Super Tickets (el de la maqueta 2, que la 3 mantiene): un ticket blanco sobre naranja.
export const Logo = () => (
  <svg class="logo" viewBox="0 0 48 48" aria-hidden="true">
    <rect width="48" height="48" rx="13" fill="var(--accent)" />
    <path d="M15 10h18v28l-3-2.2-3 2.2-3-2.2-3 2.2-3-2.2-3 2.2z" fill="#fff" />
    <path
      d="M19 17h10M19 22h10M19 27h6"
      stroke="var(--accent)"
      stroke-width="2.4"
      stroke-linecap="round"
    />
  </svg>
);
