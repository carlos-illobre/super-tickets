// El aviso único de la aplicación (00 · R3.5): uno a la vez, 5 segundos, con «Deshacer» si el cambio
// lo tiene. El de guardado lleva la marca del comercio al lado de su nombre (05 · R1.6): el texto
// hasta el nombre (`lead`) y la marca.
import { createNotices } from '@carlos-illobre/app-kit/notices';
import type { Chain } from '@super-tickets/shared/contracts/purchases';
import { appSettings } from './settings.ts';

export type NoticeMark = { lead: string; mark: Chain };

export const notices = createNotices<NoticeMark>(appSettings.noticeMs);
