import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { protocolFixture } from '../test-fixtures/protocols';
let store: Map<string, string>;
let subscription: any;
beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  store = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => store.delete(k),
  });
  vi.stubGlobal('window', { PushManager: class {}, Notification: class {} });
  vi.stubGlobal('Notification', {
    permission: 'granted',
    requestPermission: vi.fn(async () => 'granted'),
  });
  subscription = {
    toJSON: () => ({
      endpoint: 'https://web.push.apple.com/example',
      keys: { auth: 'a'.repeat(22), p256dh: 'b'.repeat(87) },
    }),
    unsubscribe: vi.fn(async () => true),
  };
  const registration = {
    pushManager: {
      getSubscription: vi.fn(async () => subscription),
      subscribe: vi.fn(async () => subscription),
    },
  };
  vi.stubGlobal('navigator', {
    onLine: true,
    serviceWorker: {
      ready: Promise.resolve(registration),
      getRegistration: vi.fn(async () => registration),
    },
  });
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      Response.json(url.endsWith('/config') ? { publicKey: 'a'.repeat(87) } : { ok: true }),
    ),
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
it('sin consentimiento no hace solicitudes; habilitar solicita permiso y sólo envía suscripción/horarios', async () => {
  const client = await import('./client');
  const s = protocolFixture(Date.now()).draft!;
  s.lastActivityAt = Date.now();
  client.syncSessionNotifications(s);
  await vi.advanceTimersByTimeAsync(500);
  expect(fetch).not.toHaveBeenCalled();
  await client.enablePush({ idle: true, rest: true });
  expect(Notification.requestPermission).toHaveBeenCalledTimes(1);
  const sent = vi
    .mocked(fetch)
    .mock.calls.map(([, options]) => JSON.parse(String(options?.body || 'null')))
    .filter(Boolean);
  expect(Object.keys(sent[0]).sort()).toEqual(['endpoint', 'keys']);
  expect(Object.keys(sent[1]).sort()).toEqual(['idle', 'rest', 'revision']);
  expect(client.pushSnapshot().enabled).toBe(true);
});
it('permiso denegado no transmite ni guarda credenciales', async () => {
  vi.mocked(Notification.requestPermission).mockResolvedValue('denied');
  const client = await import('./client');
  await expect(client.enablePush({ idle: true, rest: true })).rejects.toThrow('No se habilitaron');
  expect(fetch).not.toHaveBeenCalled();
  expect(store.size).toBe(0);
});
it('fallo de red conserva última revisión y al recuperar conexión envía sólo la cancelación nueva', async () => {
  const client = await import('./client');
  await client.enablePush({ idle: true, rest: true });
  vi.mocked(fetch).mockClear();
  const s = protocolFixture(Date.now()).draft!;
  s.lastActivityAt = Date.now();
  s.restEndsAt = Date.now() + 90000;
  vi.mocked(fetch).mockRejectedValue(new Error('offline'));
  client.syncSessionNotifications(s);
  await client.flushPush();
  expect(client.pushSnapshot().status).toContain('offline');
  vi.mocked(fetch).mockResolvedValue(Response.json({ ok: true }));
  client.syncSessionNotifications({ ...s, status: 'paused' });
  await client.flushPush();
  const last = vi.mocked(fetch).mock.calls.at(-1)!;
  expect(JSON.parse(String(last[1]?.body))).toMatchObject({ idle: null, rest: null, revision: 3 });
  expect(JSON.parse(store.get('forja-push-v1')!).pending).toBeUndefined();
});
it('si cambia la sesión durante un envío, vacía la cola con la revisión más reciente', async () => {
  const client = await import('./client');
  await client.enablePush({ idle: true, rest: true });
  let release!: (value: Response) => void;
  vi.mocked(fetch).mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        release = resolve;
      }),
  );
  const s = protocolFixture(Date.now()).draft!;
  s.lastActivityAt = Date.now();
  client.syncSessionNotifications(s);
  const flight = client.flushPush();
  client.syncSessionNotifications(null);
  release(Response.json({ ok: true }));
  await flight;
  expect(JSON.parse(String(vi.mocked(fetch).mock.calls.at(-1)![1]?.body))).toMatchObject({
    idle: null,
    rest: null,
  });
  expect(JSON.parse(store.get('forja-push-v1')!).pending).toBeUndefined();
});
it('desactivar borra alarmas antes de cancelar suscripción y olvidar credenciales', async () => {
  const client = await import('./client');
  await client.enablePush({ idle: true, rest: true });
  await client.disablePush();
  expect(vi.mocked(fetch).mock.calls.at(-1)![1]?.method).toBe('DELETE');
  expect(subscription.unsubscribe).toHaveBeenCalledTimes(1);
  expect(store.size).toBe(0);
});
it('baja fallida conserva credencial para reintentar sin fingir éxito', async () => {
  const client = await import('./client');
  await client.enablePush({ idle: true, rest: true });
  vi.mocked(fetch).mockRejectedValue(new Error('offline'));
  await expect(client.disablePush()).rejects.toThrow();
  expect(store.size).toBe(1);
  expect(subscription.unsubscribe).not.toHaveBeenCalled();
});
it('prueba repetida informa que sigue programada y límite real explica la espera', async () => {
  const client = await import('./client');
  await client.enablePush({ idle: true, rest: true });
  vi.mocked(fetch).mockResolvedValueOnce(
    Response.json({ ok: true, alreadyScheduled: true, scheduledAt: Date.now() + 15000 }),
  );
  await client.testPush();
  expect(client.pushSnapshot().status).toContain('Ya hay una prueba programada');
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({ code: 'RATE_LIMITED' }, { status: 429 }));
  await expect(client.testPush()).rejects.toThrow('Esperá un minuto');
});
