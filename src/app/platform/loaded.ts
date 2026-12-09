// Lo que muestra una pantalla que solo se mira (Gastos, la inflación, un producto): se trae al abrirse,
// al cambiar lo que se mira y al volver la conexión; sin ella, se ve lo último visto (00 · R3.2). Una
// respuesta de otra clave (un mes que ya se dejó) no se muestra. `gone`: el servidor dice que ya no
// existe (un producto que se unió a otro).
import type { ApiResult } from '@carlos-illobre/app-kit/api';
import { useStore } from '@carlos-illobre/app-kit/store';
import { useEffect, useState } from 'preact/hooks';
import { api } from './api.ts';
import { lastSeen } from './last-seen.ts';

export function useLoaded<T>(key: string, fetch: () => Promise<ApiResult<T>>) {
  const online = useStore(api.online);
  const [loaded, setLoaded] = useState<{ key: string; data: T } | undefined>(undefined);
  const [failed, setFailed] = useState<'failed' | 'gone' | undefined>(undefined);

  async function load() {
    setFailed(undefined);
    const result = await fetch();
    if (result.ok) return setLoaded({ key, data: result.data });
    setFailed(result.error === 'not-found' ? 'gone' : 'failed');
  }

  useEffect(() => {
    if (online) void load();
  }, [online, key]);

  const shown = lastSeen.useLastSeen(key, loaded?.key === key ? loaded.data : undefined);
  return {
    shown,
    // Lo que se ve mientras no hay nada que mostrar.
    missing: failed || !online ? ('failed' as const) : ('loading' as const),
    gone: failed === 'gone',
    online,
    retry: () => void load(),
  };
}
