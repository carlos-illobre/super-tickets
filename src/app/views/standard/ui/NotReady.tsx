// Lo que muestra una pantalla mientras no tiene qué mostrar (maqueta 3): dónde va a aparecer
// mientras carga, que no está, o que no se pudo traer con «Reintentar». Las clases son las del
// detalle de una compra (purchases/Purchase.css), que la pantalla ya importa.
type Texts = { loading: string; missing: string; failed: string; retry: string };

type Props = { state: 'loading' | 'failed' | 'missing'; texts: Texts; retry(): void };

export function NotReady({ state, texts, retry }: Props) {
  if (state === 'loading')
    return <div class="list purchase-skeleton" role="status" aria-label={texts.loading} />;
  return (
    <div class="purchase-empty">
      <p>{state === 'missing' ? texts.missing : texts.failed}</p>
      {state === 'failed' && (
        <button type="button" class="btn" onClick={retry}>
          {texts.retry}
        </button>
      )}
    </div>
  );
}
