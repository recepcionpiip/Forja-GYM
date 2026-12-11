import type { Session } from '../domain/types';
import { INACTIVITY_MS } from '../domain/inactivity';

export interface Preferences {
  idle: boolean;
  rest: boolean;
}
export interface Deadlines {
  idle: number | null;
  rest: number | null;
}
export function deadlines(
  session: Session | null,
  preferences: Preferences,
  now = Date.now(),
): Deadlines {
  if (!session || session.status !== 'active') return { idle: null, rest: null };
  const idle =
    session.lastActivityAt === undefined
      ? null
      : Math.max(session.lastActivityAt, session.runningSince ?? 0) + INACTIVITY_MS;
  return {
    idle: preferences.idle && idle !== null && idle > now ? idle : null,
    rest:
      preferences.rest && session.restEndsAt && session.restEndsAt > now
        ? session.restEndsAt
        : null,
  };
}
