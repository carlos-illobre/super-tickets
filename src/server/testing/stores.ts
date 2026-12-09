// Comercios en las pruebas del servidor que no piden la lista de Comercios ni un comercio, ni unen
// sucursales: no hace falta lo que stores lee de las compras, que no se llama.
import { createEvents } from '@carlos-illobre/server-kit';
import type { PurchaseFacts, StoreEvents } from '../modules/stores/index.ts';

export const noStoreFacts = { facts: {} as PurchaseFacts, events: createEvents<StoreEvents>() };
