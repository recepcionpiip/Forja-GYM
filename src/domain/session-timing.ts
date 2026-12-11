import { localDate, sessionSeconds } from './metrics';
import type { Session } from './types';
import { reconcileInactivity } from './inactivity';

export interface SessionTiming {
  minutes: number;
  finishedAt: string;
}

/** A review trigger, never a physiological limit or an inferred training duration. */
export function needsTimingReview(session: Session, now = Date.now()): boolean {
  return (
    session.idlePausedAt !== undefined ||
    sessionSeconds(session, now) > 180 * 60 ||
    localDate(new Date(session.startedAt)) !== localDate(new Date(now))
  );
}

export function correctSessionTiming(
  session: Session,
  timing: SessionTiming,
  now = Date.now(),
): Session {
  const start = Date.parse(session.startedAt),
    end = Date.parse(timing.finishedAt);
  if (!Number.isFinite(end) || !Number.isFinite(start) || end < start || end > now)
    throw new Error('El fin debe estar entre el inicio de la sesión y el momento actual.');
  if (!Number.isFinite(timing.minutes) || timing.minutes <= 0 || timing.minutes > 10080)
    throw new Error('Ingresá una duración mayor a cero y de hasta 10080 minutos.');
  const elapsedSeconds = Math.round(timing.minutes * 60);
  if (elapsedSeconds < 1 || elapsedSeconds * 1000 > end - start)
    throw new Error('La duración debe caber entre el inicio y el fin, descontando las pausas.');
  return {
    ...session,
    status: 'finished',
    finishedAt: new Date(end).toISOString(),
    elapsedSeconds,
    runningSince: undefined,
    restEndsAt: undefined,
    idlePausedAt: undefined,
  };
}

export function finishSession(session: Session, timing?: SessionTiming, now = Date.now()): Session {
  if (session.status === 'finished') throw new Error('La sesión ya está finalizada.');
  session = reconcileInactivity(session, now);
  if (!session.exercises.some((e) => e.sets.some((s) => s.completed)))
    throw new Error('Completá al menos una serie antes de finalizar.');
  if (timing) return correctSessionTiming(session, timing, now);
  if (needsTimingReview(session, now))
    throw new Error('Revisá la duración y el horario antes de finalizar.');
  return {
    ...session,
    status: 'finished',
    finishedAt: new Date(now).toISOString(),
    elapsedSeconds: Math.floor(sessionSeconds(session, now)),
    runningSince: undefined,
    restEndsAt: undefined,
    idlePausedAt: undefined,
  };
}

/** datetime-local must use the user's local clock, never a sliced UTC string. */
export function localDateTime(iso: string): string {
  const date = new Date(iso);
  return `${localDate(date)}T${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}:${String(date.getSeconds()).padStart(2, '0')}`;
}
