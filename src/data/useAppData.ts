import { useEffect, useRef, useState } from 'react';
import type { AppData } from '../domain/types';
import { loadData, saveData, validateData } from './repository';
import { reconcileInactivity } from '../domain/inactivity';
import { startPushSync, syncSessionNotifications } from '../notifications/client';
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
          syncSessionNotifications(loaded.draft);
          if (loaded.draft && reconcileInactivity(loaded.draft) !== loaded.draft)
            await update((d) => d);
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
    const checkIdle = () => {
      const draft = current.current?.draft;
      if (!cancelled && draft && reconcileInactivity(draft) !== draft) void update((d) => d);
    };
    const timer = window.setInterval(checkIdle, 1000);
    const stopPush = startPushSync();
    window.addEventListener('focus', checkIdle);
    window.addEventListener('pageshow', checkIdle);
    document.addEventListener('visibilitychange', checkIdle);
    return () => {
      cancelled = true;
      clearInterval(timer);
      stopPush();
      window.removeEventListener('focus', checkIdle);
      window.removeEventListener('pageshow', checkIdle);
      document.removeEventListener('visibilitychange', checkIdle);
      release();
    };
  }, []);
  function update(change: (previous: AppData) => AppData): Promise<boolean> {
    if (!current.current) return Promise.resolve(false);
    let next: AppData;
    try {
      const changed = change(current.current);
      next = validateData({
        ...changed,
        draft: changed.draft ? reconcileInactivity(changed.draft) : null,
        updatedAt: new Date().toISOString(),
      });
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
          if (current.current === next) syncSessionNotifications(next.draft);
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
