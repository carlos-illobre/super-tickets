// Cuándo tiene sentido hablar con el servidor: con la pestaña a la vista y con red. Oculta, la
// aplicación no pide nada nunca.
export const canReach = () => document.visibilityState === 'visible' && navigator.onLine;

// Avisa cada vez que cambia la red o la vista; devuelve cómo dejar de avisar.
export function watchReach(listener: () => void): () => void {
  document.addEventListener('visibilitychange', listener);
  addEventListener('online', listener);
  addEventListener('offline', listener);
  return () => {
    document.removeEventListener('visibilitychange', listener);
    removeEventListener('online', listener);
    removeEventListener('offline', listener);
  };
}
