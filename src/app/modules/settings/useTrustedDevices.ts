// El modelo de «Celulares con la huella» en Configuración (08 · R4; 01 · R4): la lista con cuándo se
// habilitó y cuándo se usó cada uno, «Quitar» con «Deshacer» y «Usar la huella en este celular» si
// este celular puede y no la tiene. Sin conexión, lo que cambia algo queda apagado (00 · R3.2).
import { useStore } from '@carlos-illobre/app-kit/store';
import { formatDate } from '@supermercado/shared/format';
import { useEffect, useState } from 'preact/hooks';
import { api } from '../../platform/api.ts';
import { notices } from '../../platform/notices.ts';
import {
  canTrustHere,
  signInTexts,
  type TrustedDevice,
  trustedDevicesApi,
  trustThisDevice,
} from '../sign-in/index.ts';
import { texts } from './texts.ts';

export type DeviceRow = {
  id: string;
  name: string;
  isThisDevice: boolean;
  since: string;
  lastUsed: string;
};

export type TrustedDevicesModel = {
  state: 'loading' | 'failed' | 'ready';
  devices: DeviceRow[];
  canTrustHere: boolean;
  // Sin conexión no se puede quitar ni habilitar.
  canChange: boolean;
  busy: boolean;
  remove(id: string): void;
  trustHere(): void;
  retry(): void;
};

type Loaded = { today: string; canTrustThisDevice: boolean; devices: TrustedDevice[] };

const toRow = (device: TrustedDevice, today: string): DeviceRow => ({
  id: device.id,
  name: device.deviceName,
  isThisDevice: device.isThisDevice,
  since: texts.since(formatDate(device.createdAt)),
  lastUsed: texts.lastUsed(
    device.lastUsedAt.date === today
      ? texts.today(device.lastUsedAt.time)
      : formatDate(device.lastUsedAt.date),
  ),
});

// La lista del servidor: al abrirse y al volver la conexión.
function useDeviceList(online: boolean) {
  const [loaded, setLoaded] = useState<Loaded | undefined>(undefined);
  const [failed, setFailed] = useState(false);

  async function load() {
    setFailed(false);
    const result = await trustedDevicesApi.list();
    if (!result.ok) return setFailed(true);
    const { today, canTrustThisDevice, trustedDevices } = result.data;
    setLoaded({ today, canTrustThisDevice, devices: trustedDevices });
  }

  useEffect(() => {
    if (online) void load();
  }, [online]);
  return { loaded, failed, load };
}

export function useTrustedDevices(): TrustedDevicesModel {
  const online = useStore(api.online);
  const { loaded, failed, load } = useDeviceList(online);
  const [busy, setBusy] = useState(false);
  const [deviceCan, setDeviceCan] = useState(false);
  useEffect(() => {
    void canTrustHere().then(setDeviceCan);
  }, []);

  async function remove(id: string) {
    const device = loaded?.devices.find((each) => each.id === id);
    if (!(device && (await trustedDevicesApi.remove(id)).ok)) return;
    await load();
    notices.notify(texts.removed(device.deviceName), {
      label: texts.undo,
      run: () => void trustedDevicesApi.restore(id).then(load),
    });
  }

  async function trustHere() {
    setBusy(true);
    const trusted = await trustThisDevice();
    setBusy(false);
    if (!trusted) return;
    notices.notify(signInTexts.passkeyEnabled);
    await load();
  }

  return {
    state: loaded ? 'ready' : failed ? 'failed' : 'loading',
    devices: loaded ? loaded.devices.map((device) => toRow(device, loaded.today)) : [],
    canTrustHere: deviceCan && loaded?.canTrustThisDevice === true,
    canChange: online && !busy,
    busy,
    remove: (id) => void remove(id),
    trustHere: () => void trustHere(),
    retry: () => void load(),
  };
}
