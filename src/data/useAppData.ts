import { useEffect, useRef, useState } from 'react';
import type { AppData } from '../domain/types';
import { loadData, saveData, validateData } from './repository';
export default function useAppData() {
  const [data, setData] = useState<AppData | null>(null),
    [error, setError] = useState(''),
    [saving, setSaving] = useState(false),
    [locked, setLocked] = useState(false);
  const current = useRef<AppData | null>(null),
    queue = useRef(Promise.resolve()),
    pending = useRef(0);
  useEffect(() => {
    let cancelled = false;
    let release: () => void = () => {};
    const init = async () => {
      try {
        const loaded = await loadData();
        if (!cancelled) {
          current.current = loaded;
          setData(loaded);
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'No se pudo abrir IndexedDB.');
      }
    };
    if (navigator.locks) {
      void navigator.locks.request('forja-writer', { ifAvailable: true }, async (lock) => {
        if (cancelled) return;
        if (!lock) {
          setLocked(true);
          return;
        }
        const hold = new Promise<void>((resolve) => {
          release = resolve;
        });
        await init();
        if (!cancelled) await hold;
      });
    } else void init();
    return () => {
      cancelled = true;
      release();
    };
  }, []);
  function update(change: (previous: AppData) => AppData): Promise<boolean> {
    if (!current.current) return Promise.resolve(false);
    let next: AppData;
    try {
      next = validateData({ ...change(current.current), updatedAt: new Date().toISOString() });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Datos no válidos.');
      return Promise.resolve(false);
    }
    current.current = next;
    setData(next);
    pending.current++;
    setSaving(true);
    const result = queue.current
      .then(() => saveData(next))
      .then(
        () => {
          setError('');
          return true;
        },
        (e) => {
          setError(
            `No se pudo guardar. Tus cambios siguen en esta pantalla: ${e instanceof Error ? e.message : 'almacenamiento no disponible'}. Exportá un respaldo e intentá nuevamente.`,
          );
          return false;
        },
      )
      .finally(() => {
        pending.current--;
        if (!pending.current) setSaving(false);
      });
    queue.current = result.then(() => {});
    return result;
  }
  return { data, error, saving, locked, update, retry: () => update((d) => d) };
}
