// El modelo de Productos (06 · pantalla 1; diseño de products, «1 · Productos»): busca mientras se
// escribe, con una espera de 250 ms entre teclas y un solo pedido en vuelo (si se escribió algo más,
// se pide al volver el que está en vuelo). Sin nada escrito, los comprados más recientemente (R4.2).
// Sin conexión se ve lo último visto, y se busca en lo último visto sin nada escrito (00 · R3.2).
import { useStore } from '@carlos-illobre/app-kit/store';
import type { ProductList } from '@super-tickets/shared/contracts/products';
import { useEffect, useRef, useState } from 'preact/hooks';
import { api } from '../../platform/api.ts';
import { lastSeen } from '../../platform/last-seen.ts';
import { paths, router } from '../../platform/router.ts';
import { productsApi } from './api.ts';
import { matches, type ProductRowView, productRowView } from './rules.ts';
import { texts } from './texts.ts';

export type ProductsModel = {
  // `none`: todavía no hay ningún producto (06 · pantalla 1, «Vacía»).
  state: 'loading' | 'failed' | 'none' | 'ready';
  query: string;
  search(text: string): void;
  clear(): void;
  rows: ProductRowView[];
  // Lo que dice si lo buscado no encontró nada.
  empty: string | null;
  // «Cargar ticket» anda solo con conexión (00 · R2.1).
  canUpload: boolean;
  upload(): void;
  retry(): void;
  // Tocar un producto abre su detalle (pantalla 2).
  open(id: string): void;
};

export const searchWaitMs = 250;

type Loaded = { query: string; list: ProductList };

// Lo buscado se pide de a uno: lo que se escribe mientras hay un pedido en vuelo se pide al volver.
// Mientras llega lo nuevo, se sigue viendo lo anterior.
function useSearch(asked: string, online: boolean) {
  const [loaded, setLoaded] = useState<Loaded | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const flying = useRef(false);
  const wanted = useRef(asked);
  wanted.current = asked;

  async function load() {
    if (flying.current) return;
    flying.current = true;
    setFailed(false);
    const query = wanted.current;
    const result = await productsApi.list(query);
    flying.current = false;
    if (!result.ok) return setFailed(true);
    setLoaded({ query, list: result.data });
    if (wanted.current !== query) await load();
  }

  useEffect(() => {
    if (online) void load();
  }, [online, asked]);
  return { loaded, failed, retry: load };
}

// Con conexión, lo que trajo el servidor; sin ella, lo último visto de eso o, si no, lo último visto
// sin nada escrito, filtrado acá.
function useShown(asked: string, online: boolean, loaded: Loaded | undefined) {
  const fresh = loaded?.query === asked ? loaded.list : undefined;
  const seen = lastSeen.useLastSeen(`products:${asked}`, fresh);
  const all = lastSeen.useLastSeen<ProductList>('products:', undefined);
  if (seen) return { query: asked, list: seen };
  if (online) return loaded;
  if (asked === '' || all === undefined) return undefined;
  return { query: asked, list: { products: all.products.filter((row) => matches(row, asked)) } };
}

export function useProducts(): ProductsModel {
  const online = useStore(api.online);
  const [query, setQuery] = useState('');
  const [asked, setAsked] = useState('');
  useEffect(() => {
    const wait = setTimeout(() => setAsked(query.trim()), searchWaitMs);
    return () => clearTimeout(wait);
  }, [query]);
  const { loaded, failed, retry } = useSearch(asked, online);
  const shown = useShown(asked, online, loaded);
  const rows = shown?.list.products.map(productRowView) ?? [];
  const missing = failed || !online ? 'failed' : 'loading';
  return {
    state: shown ? (shown.query === '' && rows.length === 0 ? 'none' : 'ready') : missing,
    query,
    search: setQuery,
    clear: () => {
      setQuery('');
      setAsked('');
    },
    rows,
    empty: shown && rows.length === 0 ? texts.noResults(shown.query) : null,
    canUpload: online,
    upload: () => router.navigate(paths.camera),
    retry: () => void retry(),
    open: (id) => router.navigate(paths.product(id)),
  };
}
