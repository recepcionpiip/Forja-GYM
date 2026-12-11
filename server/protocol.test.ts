import { describe, expect, it } from 'vitest';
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
const now = 1800000000000;
const device = (): Device => ({
  subscription: {
    endpoint: 'https://web.push.apple.com/valid',
    keys: { auth: 'A'.repeat(22), p256dh: 'B'.repeat(87) },
  },
  revision: 0,
  expires: now + EXPIRY,
  jobs: [],
  sent: [],
  day: Math.floor(now / DAY),
  count: 0,
});
describe('contrato de avisos', () => {
  it('acepta subdominios Apple documentados sin aceptar dominios parecidos', () => {
    for (const endpoint of ['https://web.push.apple.com/x', 'https://region.push.apple.com/x'])
      expect(subscriptionSchema.safeParse({ ...device().subscription, endpoint }).success).toBe(
        true,
      );
    for (const endpoint of [
      'https://push.apple.com.evil.test/x',
      'https://evilpush.apple.com/x',
      'https://region.push.apple.com.evil.test/x',
    ])
      expect(subscriptionSchema.safeParse({ ...device().subscription, endpoint }).success).toBe(
        false,
      );
  });
  it('mantiene descanso e inactividad independientes y cancela ambos', () => {
    const d = device();
    setSchedule(d, { revision: 1, idle: now + 900000, rest: now + 90000 }, now);
    expect(d.jobs).toHaveLength(2);
    expect(nextAlarm(d)).toBe(now + 90000);
    setSchedule(d, { revision: 2, idle: null, rest: null }, now);
    expect(d.jobs).toHaveLength(0);
    expect(nextAlarm(d)).toBe(now + EXPIRY);
  });
  it('rechaza revisiones viejas y reintentos sin duplicar ni revivir una cancelación', () => {
    const d = device();
    setSchedule(d, { revision: 2, idle: null, rest: null }, now);
    expect(setSchedule(d, { revision: 1, idle: now + 900000, rest: now + 90000 }, now)).toBe(false);
    expect(setSchedule(d, { revision: 2, idle: now + 900000, rest: now + 90000 }, now)).toBe(false);
    expect(d.jobs).toEqual([]);
  });
  it('no reenvía descansos entregados ante actividad posterior', () => {
    const d = device();
    d.sent = [jobKey({ kind: 'rest', at: now + 10000 })];
    setSchedule(d, { revision: 1, idle: now + 900000, rest: now + 10000 }, now);
    expect(d.jobs.map((j) => j.kind)).toEqual(['idle']);
  });
  it('no recrea alarmas vencidas ni acepta horarios remotos arbitrarios', () => {
    const d = device();
    setSchedule(d, { revision: 1, idle: now - 1, rest: now }, now);
    expect(d.jobs).toEqual([]);
    expect(() => setSchedule(d, { revision: 2, idle: now + 2 * DAY, rest: null }, now)).toThrow();
    expect(d.revision).toBe(1);
  });
  it('caduca descansos a un minuto y recordatorios a cinco', () => {
    expect(expiredJob({ kind: 'rest', at: now, due: now, attempts: 0 }, now + 60001)).toBe(true);
    expect(expiredJob({ kind: 'idle', at: now, due: now, attempts: 0 }, now + 60001)).toBe(false);
    expect(expiredJob({ kind: 'idle', at: now, due: now, attempts: 0 }, now + 300001)).toBe(true);
  });
  it.each([
    'http://web.push.apple.com/x',
    'https://evil.test/x',
    'https://fcm.googleapis.com.evil.test/x',
    'https://user@fcm.googleapis.com/x',
    'https://web.push.apple.com:444/x',
    'https://127.0.0.1/x',
  ])('bloquea destinos no permitidos: %s', (endpoint) => {
    expect(subscriptionSchema.safeParse({ ...device().subscription, endpoint }).success).toBe(
      false,
    );
  });
  it('rechaza datos personales y campos adicionales', () => {
    expect(
      scheduleSchema.safeParse({ revision: 1, idle: null, rest: null, weight: 80 }).success,
    ).toBe(false);
    expect(subscriptionSchema.safeParse({ ...device().subscription, name: 'Nico' }).success).toBe(
      false,
    );
  });
});
