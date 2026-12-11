import { z } from 'zod';

export const DAY = 86400000;
export const EXPIRY = 30 * DAY;
export const subscriptionSchema = z
  .object({
    endpoint: z
      .string()
      .max(2048)
      .url()
      .refine((value) => {
        const u = new URL(value);
        return (
          u.protocol === 'https:' &&
          !u.username &&
          !u.password &&
          !u.port &&
          (u.hostname.endsWith('.push.apple.com') ||
            [
              'web.push.apple.com',
              'fcm.googleapis.com',
              'updates.push.services.mozilla.com',
            ].includes(u.hostname))
        );
      }),
    keys: z
      .object({
        p256dh: z.string().regex(/^[A-Za-z0-9_-]{87}$/),
        auth: z.string().regex(/^[A-Za-z0-9_-]{22}$/),
      })
      .strict(),
  })
  .strict();
export const scheduleSchema = z
  .object({
    revision: z.number().int().nonnegative().safe(),
    idle: z.number().int().nonnegative().nullable(),
    rest: z.number().int().nonnegative().nullable(),
  })
  .strict();
export type Schedule = z.infer<typeof scheduleSchema>;
export type Subscription = z.infer<typeof subscriptionSchema>;
export type Kind = 'idle' | 'rest' | 'test';
export type Job = { kind: Kind; at: number; due: number; attempts: number };
export type Device = {
  subscription: Subscription;
  revision: number;
  expires: number;
  jobs: Job[];
  sent: string[];
  day: number;
  count: number;
};
export const jobKey = (job: Pick<Job, 'kind' | 'at'>) => `${job.kind}:${job.at}`;
export function setSchedule(device: Device, input: Schedule, now: number): boolean {
  if (input.revision <= device.revision) return false;
  if ([input.idle, input.rest].some((t) => t !== null && t > now + 17 * 60000))
    throw new Error('Horario fuera de rango. Revisá la hora automática del dispositivo.');
  device.jobs = device.jobs.filter((j) => j.kind === 'test');
  for (const kind of ['idle', 'rest'] as const) {
    const at = input[kind];
    if (at !== null && at > now && !device.sent.includes(jobKey({ kind, at })))
      device.jobs.push({ kind, at, due: at, attempts: 0 });
  }
  device.revision = input.revision;
  device.expires = now + EXPIRY;
  return true;
}
export const expiredJob = (j: Job, now: number) =>
  now > j.at + (j.kind === 'idle' ? 5 * 60000 : 60000);
export const nextAlarm = (device: Device) =>
  Math.min(device.expires, ...device.jobs.map((j) => j.due));
