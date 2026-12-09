// El canal en tiempo real del lado del servidor (ADR-017): la central y la ruta que abre el SSE.
export type { Channel, ClosedReason, Sink } from './channel.ts';
export { createHub, type EventShape, type Hub, type HubOptions } from './hub.ts';
export { openChannel } from './route.ts';
