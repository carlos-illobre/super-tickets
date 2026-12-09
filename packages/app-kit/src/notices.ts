// Los avisos al pie: un aviso corto que se va solo. Uno solo a la vez para toda la aplicación: uno
// nuevo reemplaza al anterior, y lo que hizo el anterior queda hecho. Puede traer un botón
// («Deshacer»): tocarlo cierra el aviso y hace lo suyo, y algo más que la vista sabe dibujar (`extra`,
// por ejemplo una marca al lado de un nombre). La lógica los pide con `notify`; la vista los dibuja
// con lo que lee de `current`.
import { createStore } from './store.ts';

export type NoticeAction = { label: string; run: () => void };
// `id` cambia con cada aviso, así la vista reinicia su cuenta regresiva aunque el texto se repita.
export type Notice<Extra = never> = {
  id: number;
  text: string;
  ms: number;
  action?: NoticeAction | undefined;
  extra?: Extra | undefined;
};

export function createNotices<Extra = never>(defaultMs: number) {
  const current = createStore<Notice<Extra> | undefined>(undefined);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let count = 0;
  const close = () => {
    clearTimeout(timer);
    current.set(undefined);
  };
  return {
    current,
    notify(text: string, action?: NoticeAction, ms = defaultMs, extra?: Extra): void {
      clearTimeout(timer);
      count += 1;
      current.set({ id: count, text, ms, action, extra });
      timer = setTimeout(() => current.set(undefined), ms);
    },
    act(): void {
      const notice = current.get();
      close();
      notice?.action?.run();
    },
    close,
  };
}

export type Notices = ReturnType<typeof createNotices>;
