// La fachada de entrar (diseño de sign-in; ADR-012): el módulo con su esquema y sus rutas, y los
// celulares con la huella para Configuración (08 · R4.1). Las llaves de Google se pueden cambiar por
// las de un doble de prueba; en producción, las de Google.
import { type GoogleVerifier, googleKeys } from '@carlos-illobre/sign-in/server';
import type { TrustedDevicesResponse } from '@super-tickets/shared/contracts/sign-in';
import type { Platform, ServerModule } from '../../platform/modules.ts';
import type { RequestSession } from '../../platform/session.ts';
import { createSignInContext, type SignInContext } from './context.ts';
import { addDeviceRoutes, trustedDevicesFor } from './devices-routes.ts';
import { addEntryRoutes } from './routes.ts';
import { signInSchema } from './schema.ts';

export type SignInOptions = { googleKeys?: GoogleVerifier['keys'] };

export type TrustedDevices = {
  list(session: RequestSession): Promise<TrustedDevicesResponse>;
};

export function signInModule({ googleKeys: keys = googleKeys() }: SignInOptions = {}) {
  // Lo que arma el registro, para la fachada.
  let ready: { platform: Platform; ctx: SignInContext } | undefined;
  const module: ServerModule = {
    name: 'sign-in',
    schema: signInSchema,
    register(platform) {
      const ctx = createSignInContext(platform, keys);
      ready = { platform, ctx };
      addEntryRoutes(platform, ctx);
      addDeviceRoutes(platform, ctx);
    },
  };
  const devices: TrustedDevices = {
    list: (session) => {
      const { platform, ctx } = ready as NonNullable<typeof ready>;
      return trustedDevicesFor(platform, ctx, session);
    },
  };
  return { module, devices };
}
