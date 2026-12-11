import { beforeEach, expect, it, vi } from 'vitest';
vi.mock('cloudflare:workers', () => ({
  DurableObject: class {
    ctx: any;
    env: any;
    constructor(ctx: any, env: any) {
      this.ctx = ctx;
      this.env = env;
    }
  },
}));
vi.mock('@block65/webcrypto-web-push', () => ({
  buildPushPayload: vi.fn(async () => ({ method: 'POST', body: 'encrypted' })),
}));
import worker, { NotificationDevice } from './index';
import type { Device } from './protocol';
const now = 1800000000000;
const subscription = {
  endpoint: 'https://web.push.apple.com/test',
  keys: { auth: 'a'.repeat(22), p256dh: 'b'.repeat(87) },
};
let map: Map<string, unknown>,
  alarm: number | undefined,
  device: NotificationDevice,
  env: any,
  ctx: any;
beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(Date, 'now').mockReturnValue(now);
  map = new Map();
  alarm = undefined;
  ctx = {
    blockConcurrencyWhile: (fn: () => unknown) => fn(),
    storage: {
      get: vi.fn(async (k: string) => structuredClone(map.get(k))),
      put: vi.fn(async (k: string, v: unknown) => {
        map.set(k, structuredClone(v));
      }),
      deleteAll: vi.fn(async () => {
        map.clear();
      }),
      deleteAlarm: vi.fn(async () => {
        alarm = undefined;
      }),
      setAlarm: vi.fn(async (n: number) => {
        alarm = n;
      }),
    },
  };
  env = {
    APP_ORIGIN: 'https://recepcionpiip.github.io',
    VAPID_PUBLIC_KEY: 'public',
    VAPID_PRIVATE_KEY: 'private',
    VAPID_SUBJECT: 'https://example.com',
    REGISTER_LIMIT: { limit: vi.fn(async () => ({ success: true })) },
    DEVICE_LIMIT: { limit: vi.fn(async () => ({ success: true })) },
    DEVICES: {
      idFromName: vi.fn((name: string) => name),
      get: vi.fn(() => ({ fetch: (r: Request) => device.fetch(r) })),
    },
  };
  device = new NotificationDevice(ctx, env);
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(null, { status: 201 })),
  );
});
function request(
  path: string,
  method: string,
  data?: unknown,
  token = 'a'.repeat(64),
  origin = env.APP_ORIGIN,
) {
  return worker.fetch(
    new Request('https://worker.test' + path, {
      method,
      headers: {
        Origin: origin,
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      ...(data ? { body: JSON.stringify(data) } : {}),
    }),
    env,
  );
}
async function register() {
  expect((await request('/device', 'POST', subscription)).status).toBe(200);
}
it('rechaza origen y credencial inválidos sin crear objetos', async () => {
  expect(
    (await request('/device', 'POST', subscription, 'a'.repeat(64), 'https://evil.test')).status,
  ).toBe(403);
  expect((await request('/device', 'POST', subscription, 'bad')).status).toBe(401);
  expect(env.DEVICES.get).not.toHaveBeenCalled();
});
it('configuración sólo entrega clave pública y respeta CORS', async () => {
  const response = await request('/config', 'GET');
  expect(await response.json()).toEqual({ publicKey: 'public' });
  expect(response.headers.get('Access-Control-Allow-Origin')).toBe(env.APP_ORIGIN);
});
it('limita altas antes de almacenar datos', async () => {
  env.REGISTER_LIMIT.limit.mockResolvedValue({ success: false });
  expect((await request('/device', 'POST', subscription)).status).toBe(429);
  expect(map.size).toBe(0);
});
it('no acepta campos desconocidos, destinos privados ni cuerpos grandes', async () => {
  expect(
    (await request('/device', 'POST', { ...subscription, profile: { name: 'Private' } })).status,
  ).toBe(400);
  expect(
    (await request('/device', 'POST', { ...subscription, endpoint: 'https://127.0.0.1' })).status,
  ).toBe(400);
  expect(
    (await request('/device', 'POST', { ...subscription, extra: 'x'.repeat(5000) })).status,
  ).toBe(400);
  expect(map.size).toBe(0);
});
it('entrega una sola vez y conserva una segunda alarma posterior', async () => {
  await register();
  await request('/schedule', 'PUT', { revision: 1, rest: now + 1000, idle: now + 900000 });
  vi.spyOn(Date, 'now').mockReturnValue(now + 1000);
  await device.alarm();
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(alarm).toBe(now + 900000);
  await device.alarm();
  expect(fetch).toHaveBeenCalledTimes(1);
  vi.spyOn(Date, 'now').mockReturnValue(now + 900000);
  await device.alarm();
  expect(fetch).toHaveBeenCalledTimes(2);
});
it('cancelar antes de alarma y solicitudes antiguas no envían', async () => {
  await register();
  await request('/schedule', 'PUT', { revision: 2, rest: null, idle: null });
  await request('/schedule', 'PUT', { revision: 1, rest: now + 1000, idle: now + 900000 });
  vi.spyOn(Date, 'now').mockReturnValue(now + 1000);
  await device.alarm();
  expect(fetch).not.toHaveBeenCalled();
});
it('borra suscripción y alarmas al desactivar', async () => {
  await register();
  await request('/test', 'POST');
  expect((await request('/device', 'DELETE')).status).toBe(200);
  expect(map.size).toBe(0);
  expect(alarm).toBeUndefined();
  await device.alarm();
  expect(fetch).not.toHaveBeenCalled();
});
it('elimina destinos expirados y no los reintenta', async () => {
  await register();
  await request('/test', 'POST');
  vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 410 }));
  vi.spyOn(Date, 'now').mockReturnValue(now + 15000);
  await device.alarm();
  expect(map.size).toBe(0);
  await device.alarm();
  expect(fetch).toHaveBeenCalledTimes(1);
});
it('reintenta fallas explícitas del proveedor con límite y no duplica tras resultado ambiguo', async () => {
  await register();
  await request('/test', 'POST');
  vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 503 }));
  vi.spyOn(Date, 'now').mockReturnValue(now + 15000);
  await device.alarm();
  expect(alarm).toBe(now + 30000);
  vi.mocked(fetch).mockRejectedValue(new Error('network'));
  vi.spyOn(Date, 'now').mockReturnValue(now + 30000);
  await device.alarm();
  expect((map.get('device') as Device).jobs).toEqual([]);
  await device.alarm();
  expect(fetch).toHaveBeenCalledTimes(2);
});
it('no entrega avisos viejos si el servidor despierta tarde', async () => {
  await register();
  await request('/test', 'POST');
  vi.spyOn(Date, 'now').mockReturnValue(now + 80000);
  await device.alarm();
  expect(fetch).not.toHaveBeenCalled();
});
it('usa redirect manual compatible con Workers y nunca sigue un destino redirigido', async () => {
  await register();
  await request('/test', 'POST');
  vi.mocked(fetch).mockResolvedValue(
    new Response(null, { status: 302, headers: { Location: 'https://private.invalid' } }),
  );
  vi.spyOn(Date, 'now').mockReturnValue(now + 15000);
  await device.alarm();
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(vi.mocked(fetch).mock.calls[0][1]).toMatchObject({ redirect: 'manual' });
  expect((map.get('device') as Device).jobs).toEqual([]);
});
it('doble toque de prueba conserva una sola alarma sin devolver error de conexión', async () => {
  await register();
  const first = await (await request('/test', 'POST')).json();
  const repeated = await request('/test', 'POST');
  expect(repeated.status).toBe(200);
  expect(await repeated.json()).toMatchObject({
    alreadyScheduled: true,
    scheduledAt: first.scheduledAt,
  });
  expect((map.get('device') as Device).jobs).toHaveLength(1);
});
it('una falla de almacenamiento se informa como servidor, no como datos inválidos', async () => {
  ctx.storage.put.mockRejectedValueOnce(new Error('storage unavailable'));
  const response = await request('/device', 'POST', subscription);
  expect(response.status).toBe(503);
  expect(await response.json()).toMatchObject({ code: 'STORAGE_ERROR' });
});
