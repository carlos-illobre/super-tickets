// El modelo de Exportar (09 · pantalla 1): cuántas compras e ítems trae la planilla y qué trae cada
// hoja (R1.6), y «Bajar planilla» (R1.1), que se arma en el servidor y se guarda con su nombre de
// hoy: mientras se arma lo dice y, bajada, dice su nombre. Sin compras o sin conexión, apagado
// (R1.5). Se trae al abrirse y al volver la conexión.
import { useStore } from '@carlos-illobre/app-kit/store';
import type { ExportSummary } from '@super-tickets/shared/contracts/export';
import { localDate } from '@super-tickets/shared/time';
import { useEffect, useState } from 'preact/hooks';
import { api } from '../../platform/api.ts';
import { saveFile } from '../../platform/files.ts';
import { notices } from '../../platform/notices.ts';
import { exportApi } from './api.ts';
import { texts } from './texts.ts';

export type ExportModel = {
  state: 'loading' | 'failed' | 'ready';
  retry(): void;
  hasPurchases: boolean;
  // «148 compras · 1.206 ítems», o que todavía no hay compras.
  counts: string;
  // «Hoja «Compras» · 148 renglones», «Hoja «Ítems» · 1.206 renglones».
  sheets: { purchases: string; items: string };
  canDownload: boolean;
  building: boolean;
  // El nombre de la planilla ya bajada: «super-tickets-2026-12-08.xlsx».
  downloaded: string | null;
  download(): void;
};

// «super-tickets-2026-12-08.xlsx», con la fecha de hoy, como la nombra el servidor (R1.1).
const fileName = () => `super-tickets-${localDate(new Date())}.xlsx`;

function useSummary(online: boolean) {
  const [loaded, setLoaded] = useState<ExportSummary | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  async function load() {
    setFailed(false);
    const result = await exportApi.summary();
    if (!result.ok) return setFailed(true);
    setLoaded(result.data);
  }
  useEffect(() => {
    if (online) void load();
  }, [online]);
  return { loaded, failed, load };
}

export function useExport(): ExportModel {
  const online = useStore(api.online);
  const { loaded, failed, load } = useSummary(online);
  const [building, setBuilding] = useState(false);
  const [downloaded, setDownloaded] = useState<string | null>(null);
  const purchases = loaded?.purchaseCount ?? 0;
  const items = loaded?.itemCount ?? 0;

  async function download() {
    setBuilding(true);
    const result = await exportApi.spreadsheet();
    setBuilding(false);
    if (!result.ok) {
      notices.notify(texts.downloadFailed);
      return load();
    }
    const name = fileName();
    saveFile(result.data, name);
    setDownloaded(name);
  }

  return {
    state: loaded ? 'ready' : failed ? 'failed' : 'loading',
    retry: () => void load(),
    hasPurchases: purchases > 0,
    counts: purchases > 0 ? texts.counts(purchases, items) : texts.empty,
    sheets: { purchases: texts.purchasesSheet(purchases), items: texts.itemsSheet(items) },
    canDownload: online && purchases > 0 && !building,
    building,
    downloaded,
    download: () => void download(),
  };
}
