import { getExercise } from './exercises';
import type { LoggedSet, Session } from './types';
export function localDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function sessionSeconds(session: Session, now = Date.now()): number {
  return (
    session.elapsedSeconds +
    (session.status === 'active' && session.runningSince !== undefined
      ? Math.max(0, (now - session.runningSince) / 1000)
      : 0)
  );
}
const performed = (set: LoggedSet) =>
  set.completed &&
  Number.isFinite(set.reps) &&
  set.reps > 0 &&
  Number.isFinite(set.weight) &&
  set.weight >= 0;
export function completedSets(sessions: Session[]): number {
  return sessions
    .filter((s) => s.status === 'finished')
    .reduce(
      (sum, s) => sum + s.exercises.reduce((n, e) => n + e.sets.filter(performed).length, 0),
      0,
    );
}
/** External load × repetitions. Timed/isometric work has no comparable tonnage. */
export function tonnage(sessions: Session[]): number {
  return sessions
    .filter((s) => s.status === 'finished')
    .reduce(
      (sum, s) =>
        sum +
        s.exercises
          .filter((e) => getExercise(e.exerciseId).unit === 'reps')
          .reduce(
            (n, e) => n + e.sets.filter(performed).reduce((t, x) => t + x.weight * x.reps, 0),
            0,
          ),
      0,
    );
}
export function startOfWeek(now = new Date()): Date {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}
/** Rolling 7/30 days or 12 calendar months, including today, using local day boundaries. */
export function inPeriod(
  date: string,
  period: 'week' | 'month' | 'year',
  now = new Date(),
): boolean {
  const end = new Date(now);
  end.setHours(0, 0, 0, 0);
  end.setDate(end.getDate() + 1);
  const start = new Date(end);
  if (period === 'week') start.setDate(start.getDate() - 7);
  else if (period === 'month') start.setDate(start.getDate() - 30);
  else start.setFullYear(start.getFullYear() - 1);
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(date);
  const d = new Date(dateOnly ? `${date}T12:00:00` : date);
  if (dateOnly && localDate(d) !== date) return false;
  return d >= start && d < end;
}
export function formatDate(date: string): string {
  return new Date(date.length === 10 ? `${date}T12:00:00` : date).toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'short',
  });
}
