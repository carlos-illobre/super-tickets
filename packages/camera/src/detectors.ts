// Buscar el QR en una foto entera, antes de achicarla (el QR es chico y se pierde al achicar):
// BarcodeDetector del navegador, si lee `qr_code`; si no (Safari), ZXing, que se baja recién
// entonces. Solo se toma texto ASCII imprimible hasta un largo: ni caracteres de control ni los que
// dan vuelta el texto. Quien lo usa decide si el texto le sirve.
type Hit = { rawValue: string };
type Native = {
  new (options: { formats: string[] }): { detect(source: Blob): Promise<Hit[]> };
  getSupportedFormats?: () => Promise<string[]>;
};

const printable = /^[\x20-\x7e]+$/;

async function readNative(photo: Blob): Promise<string | undefined | false> {
  const Detector = (globalThis as { BarcodeDetector?: Native }).BarcodeDetector;
  const supported = (await Detector?.getSupportedFormats?.().catch(() => [])) ?? [];
  if (!Detector || !supported.includes('qr_code')) return false;
  const [hit] = await new Detector({ formats: ['qr_code'] }).detect(photo).catch(() => []);
  return hit?.rawValue;
}

async function readZxing(photo: Blob): Promise<string | undefined> {
  const zxing = await import('@zxing/library');
  const reader = new zxing.BrowserQRCodeReader();
  const url = URL.createObjectURL(photo);
  try {
    return (await reader.decodeFromImageUrl(url)).getText();
  } catch {
    return undefined;
  } finally {
    URL.revokeObjectURL(url);
    reader.reset();
  }
}

// El texto del QR de la foto, o nada si no tiene uno que se pueda leer.
export async function findQr(photo: Blob, maxLength: number): Promise<string | undefined> {
  const native = await readNative(photo);
  const text = native === false ? await readZxing(photo) : native;
  return text !== undefined && text.length <= maxLength && printable.test(text) ? text : undefined;
}
