// Lo último que se vio de cada pantalla (00 · R3.2): si se corta la conexión con la aplicación
// abierta, se sigue mostrando; al salir se olvida (01 · R3.4).
import { createLastSeen } from '@carlos-illobre/app-kit/last-seen';

export const lastSeen = createLastSeen();
