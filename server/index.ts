import { DurableObject } from 'cloudflare:workers';
import { buildPushPayload } from '@block65/webcrypto-web-push';
import { ZodError } from 'zod';
import { pushRequestOptions } from './transport';
import {
  DAY,
  EXPIRY,
  expiredJob,
  jobKey,
  nextAlarm,
  scheduleSchema,
  setSchedule,
  subscriptionSchema,
  type Device,
} from './protocol';

interface Env {
  DEVICES: DurableObjectNamespace<NotificationDevice>;
  APP_ORIGIN: string;
  VAPID_SUBJECT: string;
  VAPID_PUBLIC_KEY: string;
  VAPID_PRIVATE_KEY: string;
  REGISTER_LIMIT: RateLimit;
  DEVICE_LIMIT: RateLimit;
}
const json = (value: unknown, status = 200) =>
  Response.json(value, { status, headers: { 'Cache-Control': 'no-store' } });
const failure = (code: string, error: string, status: number) => {
  console.warn(`FORJA_PUSH_${code}`);
  return json({ code, error }, status);
};
async function body(request: Request) {
  if (!request.headers.get('Content-Type')?.startsWith('application/json'))
    throw new Error('JSON requerido.');
  const reader = request.body?.getReader();
  if (!reader) throw new Error('Falta el cuerpo.');
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > 4096) {
      await reader.cancel();
      throw new Error('Cuerpo demasiado grande.');
    }
    chunks.push(value);
  }
  const buffer = new Uint8Array(length);
  let offset = 0;
  for (const c of chunks) {
    buffer.set(c, offset);
    offset += c.length;
  }
  return JSON.parse(new TextDecoder().decode(buffer));
}
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('Origin');
    if (origin !== env.APP_ORIGIN) return json({ error: 'Origen no permitido.' }, 403);
    const headers = {
      'Access-Control-Allow-Origin': env.APP_ORIGIN,
      Vary: 'Origin',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Cache-Control': 'no-store',
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    const path = new URL(request.url).pathname;
    let response: Response;
    if (path === '/config' && request.method === 'GET') {
      response =
        env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY
          ? json({ publicKey: env.VAPID_PUBLIC_KEY })
          : json({ error: 'Servidor pendiente de configuración.' }, 503);
    } else {
      const token = request.headers.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
      if (!token) response = json({ error: 'Autorización requerida.' }, 401);
      else if (!['/device', '/schedule', '/test'].includes(path))
        response = json({ error: 'Ruta no encontrada.' }, 404);
      else {
        // The random 256-bit bearer is the capability; only its hash becomes a storage key.
        const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
        const name = [...new Uint8Array(digest)]
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
        const allowed = await env.DEVICE_LIMIT.limit({ key: name });
        const signup = path === '/device' && request.method === 'POST';
        const registerAllowed =
          !signup ||
          (
            await env.REGISTER_LIMIT.limit({
              key: request.headers.get('CF-Connecting-IP') || 'unknown',
            })
          ).success;
        response =
          allowed.success && registerAllowed
            ? await env.DEVICES.get(env.DEVICES.idFromName(name)).fetch(request)
            : failure('RATE_LIMITED', 'Demasiadas solicitudes. Reintentá en un minuto.', 429);
      }
    }
    const result = new Response(response.body, response);
    for (const [key, value] of Object.entries(headers)) result.headers.set(key, value);
    return result;
  },
};
export class NotificationDevice extends DurableObject<Env> {
  async fetch(request: Request): Promise<Response> {
    return this.ctx.blockConcurrencyWhile(async () => {
      const now = Date.now();
      const path = new URL(request.url).pathname;
      let device = await this.ctx.storage.get<Device>('device');
      if (request.method === 'DELETE' && path === '/device') {
        await this.ctx.storage.deleteAlarm();
        await this.ctx.storage.deleteAll();
        return json({ deleted: true });
      }
      try {
        if (request.method === 'POST' && path === '/device') {
          const subscription = subscriptionSchema.parse(await body(request));
          // Reusing the capability must not replace another subscription or reset revisions.
          if (device && JSON.stringify(subscription) !== JSON.stringify(device.subscription))
            return failure(
              'SUBSCRIPTION_CHANGED',
              'Desactivá los avisos antes de cambiar la suscripción.',
              409,
            );
          device ??= {
            subscription,
            revision: -1,
            expires: now + EXPIRY,
            jobs: [],
            sent: [],
            day: Math.floor(now / DAY),
            count: 0,
          };
          device.expires = now + EXPIRY;
        } else {
          if (!device || device.expires <= now)
            return failure('EXPIRED', 'Volvé a activar los avisos.', 410);
          if (request.method === 'PUT' && path === '/schedule') {
            setSchedule(device, scheduleSchema.parse(await body(request)), now);
          } else if (request.method === 'POST' && path === '/test') {
            const pending = device.jobs.find((j) => j.kind === 'test');
            if (pending)
              return json({ ok: true, alreadyScheduled: true, scheduledAt: pending.due });
            if (device.day === Math.floor(now / DAY) && device.count >= 120)
              return failure(
                'DAILY_LIMIT',
                'Se alcanzó el límite diario de avisos. Probá mañana.',
                429,
              );
            device.jobs.push({ kind: 'test', at: now + 15000, due: now + 15000, attempts: 0 });
          } else return json({ error: 'Método no permitido.' }, 405);
        }
        await this.ctx.storage.put('device', device);
        await this.ctx.storage.setAlarm(nextAlarm(device));
        return json({
          ok: true,
          revision: device.revision,
          ...(path === '/test'
            ? { scheduledAt: device.jobs.find((j) => j.kind === 'test')?.due }
            : {}),
        });
      } catch (error) {
        if (error instanceof ZodError) {
          const code =
            path === '/device'
              ? error.issues.some((i) => i.path[0] === 'endpoint')
                ? 'SUBSCRIPTION_ENDPOINT'
                : 'SUBSCRIPTION_KEYS'
              : 'INVALID_SCHEDULE';
          return failure(code, 'Datos de avisos incompatibles. Volvé a activar los avisos.', 400);
        }
        if (error instanceof SyntaxError)
          return failure('INVALID_JSON', 'Solicitud inválida.', 400);
        if (error instanceof Error && error.message.startsWith('Horario fuera de rango'))
          return failure('CLOCK_RANGE', 'Revisá la fecha y hora automáticas del dispositivo.', 400);
        if (
          error instanceof Error &&
          ['JSON requerido.', 'Falta el cuerpo.', 'Cuerpo demasiado grande.'].includes(
            error.message,
          )
        )
          return failure('INVALID_BODY', 'Solicitud inválida.', 400);
        return failure(
          'STORAGE_ERROR',
          'El servidor no pudo guardar el aviso. Reintentá en un momento.',
          503,
        );
      }
    });
  }
  async alarm(): Promise<void> {
    await this.ctx.blockConcurrencyWhile(async () => {
      const device = await this.ctx.storage.get<Device>('device');
      if (!device) return;
      const now = Date.now();
      if (device.expires <= now) {
        await this.ctx.storage.deleteAll();
        return;
      }
      if (device.day !== Math.floor(now / DAY)) {
        device.day = Math.floor(now / DAY);
        device.count = 0;
      }
      const due = device.jobs.filter((j) => j.due <= now);
      for (const job of due) {
        device.jobs = device.jobs.filter((j) => jobKey(j) !== jobKey(job));
        const key = jobKey(job);
        if (expiredJob(job, now) || device.sent.includes(key) || device.count >= 120) continue;
        // Persist before external side effect: alarm retries cannot send the same attempt twice.
        device.sent = [...device.sent.slice(-63), key];
        device.count++;
        await this.ctx.storage.put('device', device);
        await this.ctx.storage.setAlarm(nextAlarm(device));
        try {
          const payload = await buildPushPayload(
            {
              data: { kind: job.kind, at: job.at },
              options: {
                ttl: job.kind === 'idle' ? 300 : 60,
                urgency: 'high',
                topic: `forja-${job.kind}`,
              },
            },
            { ...device.subscription, expirationTime: null },
            {
              subject: this.env.VAPID_SUBJECT,
              publicKey: this.env.VAPID_PUBLIC_KEY,
              privateKey: this.env.VAPID_PRIVATE_KEY,
            },
          );
          const response = await fetch(device.subscription.endpoint, pushRequestOptions(payload));
          // Operational codes only: never log endpoint, keys, payload, bearer or provider body.
          console.info(`FORJA_PUSH_PROVIDER_${response.status}`);
          if ([404, 410].includes(response.status)) {
            await this.ctx.storage.deleteAll();
            return;
          }
          if (
            (response.status === 429 || response.status >= 500) &&
            job.attempts < 2 &&
            !expiredJob(job, Date.now() + 15000)
          ) {
            device.sent = device.sent.filter((k) => k !== key);
            device.jobs.push({ ...job, due: Date.now() + 15000, attempts: job.attempts + 1 });
          }
        } catch (error) {
          console.warn(
            error instanceof TypeError ? 'FORJA_PUSH_SEND_TYPE_ERROR' : 'FORJA_PUSH_SEND_ERROR',
          );
          /* Ambiguous network result: do not duplicate a possibly delivered alert. */
        }
      }
      await this.ctx.storage.put('device', device);
      await this.ctx.storage.setAlarm(nextAlarm(device));
    });
  }
}
