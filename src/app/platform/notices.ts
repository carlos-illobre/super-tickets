// El aviso único de la aplicación (00 · R3.5): uno a la vez, 5 segundos, con «Deshacer» si el cambio
// lo tiene.
import { createNotices } from '@carlos-illobre/app-kit/notices';
import { appSettings } from './settings.ts';

export const notices = createNotices(appSettings.noticeMs);
