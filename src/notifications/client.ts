import { PUSH_SERVER } from './config';
import { deadlines, type Deadlines, type Preferences } from './schedule';
import type { Session } from '../domain/types';
import { pushHttpError } from './errors';

const KEY = 'forja-push-v1';
type State = Preferences & {
  enabled: boolean;
  token: string;
  revision: number;
  target?: Deadlines;
  pending?: Deadlines & { revision: number };
};
const listeners = new Set<() => void>();
let status = '';
let latest: Session | null = null;
let sending: Promise<void> | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
let disabling = false;
export const subscribePush = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
function emit(message?: string) {
  if (message !== undefined) status = message;
  listeners.forEach((l) => l());
}
function read(): State | null {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || 'null') as State | null;
    return value && /^[a-f0-9]{64}$/.test(value.token) && Number.isSafeInteger(value.revision)
      ? value
      : null;
  } catch {
    return null;
  }
}
function write(state: State) {
  localStorage.setItem(KEY, JSON.stringify(state));
  emit();
}
export function pushSnapshot() {
  const s = read();
  return {
    enabled: !!s?.enabled,
    registered: !!s,
    idle: s?.idle ?? true,
    rest: s?.rest ?? true,
    status,
    configured: !!PUSH_SERVER,
  };
}
export function pushUnavailable(): string {
  if (!PUSH_SERVER) return 'Servidor de avisos pendiente de publicación.';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window))
    return 'En iPhone, abrí FORJA desde la pantalla de inicio con iOS 16.4 o posterior.';
  if (Notification.permission === 'denied')
    return 'Los avisos están bloqueados. Revisá Ajustes → Notificaciones → FORJA GYM.';
  return '';
}
async function request(path: string, method: string, token?: string, data?: unknown) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  let response: Response;
  try {
    response = await fetch(PUSH_SERVER + path, {
      method,
      mode: 'cors',
      credentials: 'omit',
      cache: 'no-store',
      keepalive: true,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(data !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(data !== undefined ? { body: JSON.stringify(data) } : {}),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
  if (!response.ok) {
    let code: unknown;
    try {
      code = (await response.json()).code;
    } catch {
      /* Non-JSON infrastructure failure. */
    }
    throw new Error(pushHttpError(path, response.status, code));
  }
  return response.json();
}
export async function enablePush(preferences: Preferences) {
  const unavailable = pushUnavailable();
  if (unavailable) throw new Error(unavailable);
  // First asynchronous action must be the user-gesture permission prompt on iOS.
  const permission = await Notification.requestPermission();
  if (permission !== 'granted')
    throw new Error('No se habilitaron los avisos. Podés seguir entrenando normalmente.');
  const registration = await navigator.serviceWorker.ready;
  const config = await request('/config', 'GET');
  if (typeof config.publicKey !== 'string' || !/^[A-Za-z0-9_-]{87}$/.test(config.publicKey))
    throw new Error('Clave del servidor inválida.');
  let subscription = await registration.pushManager.getSubscription();
  subscription ??= await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: Uint8Array.from(
      atob(config.publicKey.replace(/-/g, '+').replace(/_/g, '/')),
      (c) => c.charCodeAt(0),
    ),
  });
  const previous = read();
  const token =
    previous?.token ??
    [...crypto.getRandomValues(new Uint8Array(32))]
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  // Persist the cancellation credential before any upload, including interrupted setup.
  write({ ...preferences, enabled: false, token, revision: previous?.revision ?? 0 });
  const json = subscription.toJSON();
  await request('/device', 'POST', token, { endpoint: json.endpoint, keys: json.keys });
  write({ ...preferences, enabled: true, token, revision: previous?.revision ?? 0 });
  emit('Avisos activados. Podés enviar una prueba y bloquear el iPhone.');
  syncSessionNotifications(latest);
  await flushPush();
}
export function syncSessionNotifications(session: Session | null) {
  latest = session;
  const state = read();
  if (!state?.enabled || disabling || !PUSH_SERVER) return;
  const target = deadlines(session, state);
  if (JSON.stringify(target) === JSON.stringify(state.target)) return;
  const urgent =
    !session ||
    session.status !== 'active' ||
    state.target?.rest !== target.rest ||
    (typeof document !== 'undefined' && document.visibilityState === 'hidden');
  state.target = target;
  state.pending = { ...target, revision: ++state.revision };
  try {
    write(state);
  } catch {
    emit('No se pudo guardar la configuración de avisos.');
    return;
  }
  clearTimeout(timer);
  if (urgent) void flushPush();
  else timer = setTimeout(() => void flushPush(), 300);
}
export function flushPush(): Promise<void> {
  if (sending) return sending;
  sending = (async () => {
    while (!disabling) {
      const state = read();
      if (!state?.enabled || !state.pending || !PUSH_SERVER) return;
      if (!navigator.onLine) {
        emit('Sin conexión: los avisos nuevos o cancelados están pendientes de sincronizar.');
        return;
      }
      if (!('Notification' in window) || Notification.permission !== 'granted') {
        emit('Permiso de notificaciones desactivado. Revisalo en Ajustes.');
        return;
      }
      const pending = state.pending;
      try {
        await request('/schedule', 'PUT', state.token, pending);
        const current = read();
        if (!current || current.token !== state.token) return;
        if (current.pending?.revision === pending.revision) {
          delete current.pending;
          write(current);
        }
        emit('Avisos sincronizados. La entrega depende de Internet y de los ajustes del iPhone.');
      } catch (e) {
        emit(e instanceof Error ? e.message : 'No se pudo sincronizar el aviso.');
        return;
      }
    }
  })().finally(() => {
    sending = undefined;
  });
  return sending;
}
export async function disablePush() {
  disabling = true;
  clearTimeout(timer);
  try {
    await sending;
    const state = read();
    if (state && PUSH_SERVER) await request('/device', 'DELETE', state.token);
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      const subscription = await registration?.pushManager?.getSubscription();
      if (subscription && !(await subscription.unsubscribe()))
        throw new Error('No se pudo cancelar el permiso de envío. Reintentá.');
    }
    localStorage.removeItem(KEY);
    emit('Avisos desactivados y eliminados del servidor.');
  } finally {
    disabling = false;
  }
}
export async function testPush() {
  const state = read();
  if (!state?.enabled) throw new Error('Primero activá los avisos.');
  const result = await request('/test', 'POST', state.token);
  emit(
    result.alreadyScheduled
      ? 'Ya hay una prueba programada. Esperá el aviso; no hace falta volver a tocar el botón.'
      : 'Prueba programada para dentro de 15 segundos. Bloqueá el iPhone para comprobar la recepción.',
  );
}
export function changePushPreferences(preferences: Preferences) {
  const state = read();
  if (!state) return;
  write({ ...state, ...preferences, target: undefined });
  syncSessionNotifications(latest);
}
export function startPushSync() {
  const retry = () => {
    syncSessionNotifications(latest);
    void flushPush();
  };
  const interval = setInterval(retry, 30000);
  window.addEventListener('online', retry);
  window.addEventListener('pagehide', retry);
  document.addEventListener('visibilitychange', retry);
  return () => {
    clearInterval(interval);
    window.removeEventListener('online', retry);
    window.removeEventListener('pagehide', retry);
    document.removeEventListener('visibilitychange', retry);
  };
}
