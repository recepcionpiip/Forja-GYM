import { describe, expect, it } from 'vitest';
import { emptyData } from '../data/repository';
import { removeDayWalk, upsertDayWalk } from './day-walk';
import type { CardioLog } from './types';

const walk: CardioLog = {
  id: 'first',
  date: '2026-12-09',
  type: 'walk',
  minutes: 8,
  intensity: 'easy',
  planId: 'plan',
  dayId: 'day',
};

describe('Registro diario de caminata', () => {
  it('doble envío corrige el mismo registro y conserva su identificador', () => {
    const before = emptyData();
    const first = upsertDayWalk(before, walk);
    const corrected = upsertDayWalk(first, {
      ...walk,
      id: 'second',
      minutes: 12,
      intensity: 'moderate',
    });
    expect(corrected.cardio).toEqual([{ ...walk, minutes: 12, intensity: 'moderate' }]);
    expect(before.cardio).toEqual([]);
    expect(first.cardio[0].minutes).toBe(8);
  });

  it('separa fechas, días y programas; preserva cardio manual', () => {
    const data = emptyData();
    data.cardio = [{ id: 'manual', date: walk.date, type: 'walk', minutes: 20, intensity: 'easy' }];
    let next = upsertDayWalk(data, walk);
    next = upsertDayWalk(next, { ...walk, id: 'tomorrow', date: '2026-12-10' });
    next = upsertDayWalk(next, { ...walk, id: 'other-day', dayId: 'day2' });
    next = upsertDayWalk(next, { ...walk, id: 'other-plan', planId: 'plan2' });
    expect(next.cardio).toHaveLength(5);
    expect(removeDayWalk(next, walk.id).cardio.map((entry) => entry.id)).toEqual([
      'manual',
      'tomorrow',
      'other-day',
      'other-plan',
    ]);
    expect(removeDayWalk(next, 'manual').cardio).toEqual(next.cardio);
  });

  it('no convierte cardio manual u otra actividad en caminata del programa', () => {
    expect(() => upsertDayWalk(emptyData(), { ...walk, planId: undefined })).toThrow();
    expect(() => upsertDayWalk(emptyData(), { ...walk, dayId: undefined })).toThrow();
    expect(() => upsertDayWalk(emptyData(), { ...walk, type: 'bike' })).toThrow();
  });
});
