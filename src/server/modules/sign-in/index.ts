// La fachada de entrar (diseño de sign-in; ADR-012): el módulo con su esquema y sus rutas. Las llaves
// de Google se pueden cambiar por las de un doble de prueba; en producción, las de Google.
import { type GoogleVerifier, googleKeys } from '@carlos-illobre/sign-in/server';
import type { ServerModule } from '../../platform/modules.ts';
import { createSignInContext } from './context.ts';
import { addDeviceRoutes } from './devices-routes.ts';
import { addEntryRoutes } from './routes.ts';
import { signInSchema } from './schema.ts';

export type SignInOptions = { googleKeys?: GoogleVerifier['keys'] };

export const signInModule = ({
  googleKeys: keys = googleKeys(),
}: SignInOptions = {}): ServerModule => ({
  name: 'sign-in',
  schema: signInSchema,
  register(platform) {
    const ctx = createSignInContext(platform, keys);
    addEntryRoutes(platform, ctx);
    addDeviceRoutes(platform, ctx);
  },
});
