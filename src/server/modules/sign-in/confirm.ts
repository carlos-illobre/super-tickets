// Confirmar que es Carlos para guardar un servicio (01 · R3.5; ADR-018): las opciones de la huella del
// dispositivo de la sesión y la verificación de la prueba que trae el pedido que guarda, con la
// huella o con Google. Cada prueba sirve una vez; la sesión no cambia, se confirme o no.
import { fail, readBody } from '@carlos-illobre/server-kit';
import { verifyGoogleCredential } from '@carlos-illobre/sign-in/server';
import {
  type ConfirmationProof,
  confirmOptionsBody,
} from '@super-tickets/shared/contracts/sign-in';
import type { Platform } from '../../platform/modules.ts';
import type { RequestSession } from '../../platform/session.ts';
import type { SignInContext } from './context.ts';
import { ownerSubject } from './data.ts';
import { passkeyOffer, verifyPasskey } from './passkeys.ts';
import { checkOwner } from './rules.ts';
import { signInSettings } from './settings.ts';

export type Confirmations = {
  // Si la prueba confirma que es Carlos, en esta sesión.
  verify(session: RequestSession, proof: ConfirmationProof): Promise<boolean>;
};

const options = readBody(confirmOptionsBody);

// Las opciones para pedir la huella del dispositivo de la sesión, o `null` si no tiene: la
// aplicación ofrece Google.
export function addConfirmRoute({ http, sessions }: Platform, ctx: SignInContext) {
  http.post('/api/sign-in/confirm-options', sessions.required, options.step, async (c) => {
    const { deviceId } = options.of(c);
    if (deviceId !== sessions.of(c).deviceId) return fail(c, 400, 'bad-request');
    const passkey = await passkeyOffer(ctx, deviceId, 'webauthn-confirm');
    if (passkey === undefined) return fail(c, 429, 'too-many-requests');
    return c.json({ passkey });
  });
}

// La huella: el desafío de confirmar de este dispositivo y una huella habilitada en él.
const checkPasskey = (ctx: SignInContext, session: RequestSession, response: unknown, now: Date) =>
  verifyPasskey(
    ctx,
    response,
    now,
    (use, passkeyDeviceId) =>
      use?.purpose === 'webauthn-confirm' &&
      use.deviceId === session.deviceId &&
      passkeyDeviceId === session.deviceId,
  );

// Google: el pase con su `nonce` de un solo uso y la cuenta de Carlos, ya conocida.
async function checkGoogle(ctx: SignInContext, platform: Platform, credential: string) {
  const identity = await verifyGoogleCredential(credential, ctx.google);
  if (!identity) return false;
  const use = await ctx.nonces.take(identity.nonce);
  if (use?.purpose !== 'google') return false;
  const owner = checkOwner(
    identity,
    platform.config.OWNER_GOOGLE_EMAIL,
    await ownerSubject(ctx.db),
  );
  return owner === 'allowed';
}

export function createConfirmations(platform: Platform, ctx: SignInContext): Confirmations {
  const { limiter, audit } = platform;
  return {
    async verify(session, proof) {
      const method = 'passkey' in proof ? 'passkey' : 'google';
      const allowed = limiter.hit(`sign-in:confirm:${session.id}`, signInSettings.attempts).allowed;
      const confirmed =
        allowed &&
        ('passkey' in proof
          ? await checkPasskey(ctx, session, proof.passkey, platform.clock.now())
          : await checkGoogle(ctx, platform, proof.google));
      audit.record({
        type: confirmed ? 'confirmed' : 'confirmation-rejected',
        data: { method, deviceId: session.deviceId },
      });
      return confirmed;
    },
  };
}
