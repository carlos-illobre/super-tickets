// La llamada al servidor de toda la aplicación (app-kit): con la versión de los contratos, la
// conexión, cuándo contestó por última vez, la sesión cerrada y la versión vieja.
import { createApi } from '@carlos-illobre/app-kit/api';
import { contractHeader, contractVersion } from '@super-tickets/shared/contracts';

export const api = createApi({ header: contractHeader, version: contractVersion });
