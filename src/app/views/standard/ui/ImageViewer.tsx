// Imágenes a pantalla completa sobre fondo oscuro («Ver ticket», «Ver foto»; maqueta 3): una debajo
// de la otra, con «Alejar» y «Acercar» (decisión 9) y una nota al pie. Una copia en texto (la de un
// ticket que vino en el texto de un mail) se ve como texto, con su propia nota.
import { Icon } from './Icon.tsx';
import './ImageViewer.css';

type Viewer = {
  state: 'closed' | 'loading' | 'failed' | 'ready';
  images: { url: string | null; text: string | null; caption: string | null }[];
  zoom: string;
  canZoomOut: boolean;
  canZoomIn: boolean;
  close(): void;
  zoomOut(): void;
  zoomIn(): void;
};

export type ViewerTexts = {
  title: string;
  alt: string;
  note: string;
  // La nota cuando la copia es texto.
  textNote: string;
  failed: string;
  close: string;
  zoomOut: string;
  zoomIn: string;
};

function Images({ model, texts }: { model: Viewer; texts: ViewerTexts }) {
  if (model.state === 'loading') return <div class="viewer-wait" role="status" />;
  if (model.state === 'failed') return <p class="viewer-failed">{texts.failed}</p>;
  const text = model.images.some((image) => image.text !== null);
  return (
    <>
      {model.images.map((image, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: la lista no cambia mientras se ve.
        <figure key={index}>
          {image.url === null ? (
            <pre class="text-copy">{image.text}</pre>
          ) : (
            <img src={image.url} alt={texts.alt} />
          )}
          {image.caption && <figcaption class="cap">{image.caption}</figcaption>}
        </figure>
      ))}
      <p class="cap">{text ? texts.textNote : texts.note}</p>
    </>
  );
}

export const ImageViewer = ({ model, texts }: { model: Viewer; texts: ViewerTexts }) =>
  model.state === 'closed' ? null : (
    <div class="viewer" role="dialog" aria-label={texts.title}>
      <div class="bar">
        <button type="button" class="icon-button" aria-label={texts.close} onClick={model.close}>
          <Icon name="x" />
        </button>
        <b>{texts.title}</b>
        <button
          type="button"
          class="icon-button"
          aria-label={texts.zoomOut}
          disabled={!model.canZoomOut}
          onClick={model.zoomOut}
        >
          <Icon name="zout" />
        </button>
        <button
          type="button"
          class="icon-button"
          aria-label={texts.zoomIn}
          disabled={!model.canZoomIn}
          onClick={model.zoomIn}
        >
          <Icon name="zin" />
        </button>
      </div>
      <div class="sc">
        <div class="in" style={{ width: model.zoom }}>
          <Images model={model} texts={texts} />
        </div>
      </div>
    </div>
  );
