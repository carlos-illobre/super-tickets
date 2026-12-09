// Las pantallas que se bajan recién al abrirlas (ADR-005, «El peso del arranque»): si no bajan con
// red, la versión abierta es vieja y se pide la nueva.
import { createLazy } from '@carlos-illobre/app-kit/lazy';
import { api } from './api.ts';

export const useLazy = createLazy(api.updateRequired);
