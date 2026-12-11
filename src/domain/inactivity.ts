import type { Session } from './types';
import { sessionSeconds } from './metrics';

export const INACTIVITY_MS = 15 * 60 * 1000;

export function reconcileInactivity(session: Session, now = Date.now()): Session {
  if (session.status !== 'active') return session;
  // Older drafts have no reliable interaction history. Start monitoring now.
  if (session.lastActivityAt === undefined || session.lastActivityAt > now)
    return { ...session, lastActivityAt: now };
  const deadline = Math.max(session.lastActivityAt, session.runningSince ?? 0) + INACTIVITY_MS;
  if (now < deadline) return session;
  return {
    ...session,
    status: 'paused',
    elapsedSeconds: Math.floor(sessionSeconds(session, deadline)),
    runningSince: undefined,
    restEndsAt: undefined,
    idlePausedAt: deadline,
  };
}

export function resumeSession(session: Session, now = Date.now()): Session {
  if (session.status !== 'paused') return session;
  return {
    ...session,
    status: 'active',
    runningSince: now,
    lastActivityAt: now,
    idlePausedAt: undefined,
  };
}

/** Preserve a late data entry, but never let its stale UI restart a timed-out clock. */
export function recordSessionActivity(
  previous: Session,
  changed: Session,
  now = Date.now(),
): Session {
  const checked = reconcileInactivity(previous, now);
  if (checked.status === 'paused')
    return {
      ...changed,
      status: 'paused',
      elapsedSeconds: checked.elapsedSeconds,
      runningSince: undefined,
      restEndsAt: undefined,
      lastActivityAt: checked.lastActivityAt,
      idlePausedAt: checked.idlePausedAt,
    };
  return { ...changed, lastActivityAt: now, idlePausedAt: undefined };
}
