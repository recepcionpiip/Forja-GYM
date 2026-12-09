import type { AppData, CardioLog } from './types';

/** One real walking record per plan/day/local date; saving again corrects it. */
export function upsertDayWalk(data: AppData, log: CardioLog): AppData {
  if (log.type !== 'walk' || !log.planId || !log.dayId)
    throw new Error('La caminata debe estar vinculada a un día del programa.');
  const existing = data.cardio.find(
    (entry) => entry.planId === log.planId && entry.dayId === log.dayId && entry.date === log.date,
  );
  const saved = { ...log, id: existing?.id ?? log.id };
  return {
    ...data,
    cardio: existing
      ? data.cardio.map((entry) => (entry.id === existing.id ? saved : entry))
      : [...data.cardio, saved],
  };
}

/** Removing a daily completion must never erase unrelated manual cardio. */
export function removeDayWalk(data: AppData, id: string): AppData {
  return {
    ...data,
    cardio: data.cardio.filter(
      (entry) => !(entry.id === id && entry.type === 'walk' && entry.planId && entry.dayId),
    ),
  };
}
