// La cámara (03 · pantalla 1, R1.1 a R1.6): sacar las fotos del ticket en orden, verlas, repetir o
// borrar una parte, el tope de 20 y sin permiso.
import { screen, waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { fakeCamera } from '../../testing/camera.ts';
import { openSignedIn } from '../../testing/open.ts';
import { fakeServer } from '../../testing/server.ts';
import { homeKit } from '../../views/standard/app/home-kit.ts';
import { cameraKit } from '../../views/standard/receipt-upload/camera-kit.ts';

async function openCamera(options: Parameters<typeof fakeCamera>[0] = {}) {
  const camera = fakeCamera(options);
  await openSignedIn({ phone: true });
  await homeKit.upload();
  await cameraKit.waitForOpen();
  return camera;
}

// Lo que quedó para mandar, como lo armó la cámara: cada foto, el texto del JPEG de mentira. La
// aplicación se carga de nuevo al abrirse: la cola es la de esa carga.
const outbox = async () => (await import('./outbox.ts')).outbox;
const queued = async () =>
  Promise.all(
    (await outbox())
      .get()
      .flatMap(({ photos }) => photos)
      .map(async (photo) => new Blob([photo.bytes as BlobPart]).text()),
  );

describe('la cámara', () => {
  it('receipt-upload-E01: con conexión, «Cargar ticket» abre la cámara, sin el menú', async () => {
    const camera = await openCamera();
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(cameraKit.part()).toBe('Parte 1');
    expect(cameraKit.help()).toBe('Que el ticket entre derecho en el marco');
    await waitFor(() => expect(camera.started()).toBe(1));
  });

  it('app-E02: sin conexión, «Cargar ticket» está apagado y dice por qué', async () => {
    const server = fakeServer();
    await openSignedIn();
    expect(homeKit.canUpload()).toBe(true);
    expect(homeKit.uploadHint()).toBeNull();
    server.goOffline();
    await waitFor(() => expect(homeKit.canUpload()).toBe(false));
    expect(homeKit.uploadHint()).toBe('Hace falta conexión para cargar un ticket');
  });

  it('receipt-upload-E40: con una sola foto, «Leer ticket · 1 foto» sin pasar por la lista', async () => {
    const camera = await openCamera();
    await cameraKit.shoot();
    expect(cameraKit.readLabel()).toBe('Leer ticket · 1 foto');
    expect(cameraKit.photo()).toMatch(/^blob:/);
    expect(camera.stopped()).toBe(1);
  });

  it('receipt-upload-E03: «Volver a sacar» descarta la foto y la cámara queda para la misma parte', async () => {
    await openCamera();
    await cameraKit.shoot();
    await cameraKit.retake();
    expect(cameraKit.part()).toBe('Parte 1');
    await cameraKit.shoot();
    await cameraKit.read();
    expect(await queued()).toEqual(['jpeg de foto 2']);
  });

  it('receipt-upload-E02, E04: dos partes se leen en orden y vuelve a Inicio enseguida', async () => {
    await openCamera({ qr: 'https://www.afip.gob.ar/fe/qr/?p=abc' });
    await cameraKit.shoot();
    await cameraKit.addPart();
    expect(cameraKit.part()).toBe('Parte 2');
    await cameraKit.shoot();
    expect(cameraKit.parts().map(({ name }) => name)).toEqual(['Parte 1', 'Parte 2']);
    expect(cameraKit.readLabel()).toBe('Leer ticket · 2 fotos');
    expect(cameraKit.limit()).toBeNull();
    await cameraKit.read();
    expect(homeKit.isOpen()).toBe(true);
    expect(await queued()).toEqual(['jpeg de foto 1', 'jpeg de foto 2']);
    expect((await outbox()).get()[0]?.photos[0]?.qrText).toBe(
      'https://www.afip.gob.ar/fe/qr/?p=abc',
    );
    expect(homeKit.canUpload()).toBe(true);
  });

  it('receipt-upload-E41: «Repetir» en la 2 deja la nueva entre la 1 y la 3', async () => {
    await openCamera();
    await cameraKit.shoot();
    await cameraKit.addPart();
    await cameraKit.shoot();
    await cameraKit.addPart();
    await cameraKit.shoot();
    const before = cameraKit.parts();
    await cameraKit.repeat(2);
    expect(cameraKit.part()).toBe('Parte 2');
    // «Volver» sin sacar deja la lista como estaba.
    await cameraKit.back();
    expect(cameraKit.parts()).toEqual(before);
    await cameraKit.repeat(2);
    await cameraKit.shoot();
    expect(cameraKit.parts().map(({ name }) => name)).toEqual(['Parte 1', 'Parte 2', 'Parte 3']);
    await cameraKit.read();
    expect(await queued()).toEqual(['jpeg de foto 1', 'jpeg de foto 4', 'jpeg de foto 3']);
  });

  it('receipt-upload-E42: «Borrar» la 2 renumera; con una sola se sigue como con una foto', async () => {
    await openCamera();
    await cameraKit.shoot();
    await cameraKit.addPart();
    await cameraKit.shoot();
    await cameraKit.addPart();
    await cameraKit.shoot();
    await cameraKit.remove(2);
    expect(cameraKit.parts().map(({ name }) => name)).toEqual(['Parte 1', 'Parte 2']);
    expect(cameraKit.readLabel()).toBe('Leer ticket · 2 fotos');
    await cameraKit.remove(1);
    expect(cameraKit.readLabel()).toBe('Leer ticket · 1 foto');
    await cameraKit.read();
    expect(await queued()).toEqual(['jpeg de foto 3']);
  });

  it('al agregar una parte y volver sin sacarla, sigue con la foto que había', async () => {
    await openCamera();
    await cameraKit.shoot();
    await cameraKit.addPart();
    await cameraKit.back();
    expect(cameraKit.readLabel()).toBe('Leer ticket · 1 foto');
  });

  it('receipt-upload-E49: con 20 fotos, «Agregar otra parte» se apaga y dice el tope', async () => {
    await openCamera();
    await cameraKit.shoot();
    for (let part = 2; part <= 20; part++) {
      await cameraKit.addPart();
      await cameraKit.shoot();
    }
    expect(cameraKit.readLabel()).toBe('Leer ticket · 20 fotos');
    expect(cameraKit.canAddPart()).toBe(false);
    expect(cameraKit.limit()).toBe(
      'Llegaste al tope de 20 fotos por ticket: leé este y cargá el resto como otro ticket',
    );
  }, 60_000);

  it('«Cancelar» descarta todo sin preguntar y vuelve a Inicio', async () => {
    await openCamera();
    await cameraKit.shoot();
    await cameraKit.cancel();
    expect(homeKit.isOpen()).toBe(true);
    expect((await outbox()).get()).toEqual([]);
    await homeKit.upload();
    await cameraKit.waitForOpen();
    await cameraKit.cancel();
    expect(homeKit.isOpen()).toBe(true);
  });

  it('si se cancela mientras llega la cámara, la apaga apenas llega', async () => {
    const camera = fakeCamera();
    const release = camera.hold();
    await openSignedIn({ phone: true });
    await homeKit.upload();
    await cameraKit.waitForOpen();
    await cameraKit.cancel();
    release();
    await waitFor(() => expect(camera.stopped()).toBe(1));
  });

  it('si la foto no sale, lo dice y deja sacarla de nuevo', async () => {
    const camera = await openCamera();
    camera.failNext();
    await cameraKit.shoot();
    expect(cameraKit.help()).toBe('No se pudo sacar la foto. Probá de nuevo.');
    await cameraKit.shoot();
    expect(cameraKit.readLabel()).toBe('Leer ticket · 1 foto');
  });

  it('sin permiso para la cámara, dice cómo darlo en el celular', async () => {
    await openCamera({ allowed: false });
    await waitFor(() => expect(cameraKit.denied()).toBe(true));
    expect(cameraKit.deniedHelp()).toContain('Después volvé y tocá «Cargar ticket».');
    await cameraKit.back();
    expect(homeKit.isOpen()).toBe(true);
  });
});
