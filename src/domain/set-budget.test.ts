import { describe, expect, it } from 'vitest';
import { checkAdditionalSet } from './set-budget';
import type { Profile, Session, SessionExercise } from './types';
import { getExercise } from './exercises';

const NOW = Date.parse('2026-12-09T15:00:00.000Z');
const HOUR = 60 * 60 * 1000;
const profile: Profile = {
  id: 'person',
  name: 'Alex',
  age: 30,
  height: 175,
  initialWeight: 75,
  currentWeight: 75,
  level: 'beginner',
  days: 3,
  minutes: 60,
  goal: 'muscle',
  equipment: ['bodyweight', 'dumbbells', 'cable'],
  limitations: [],
  limitationNotes: '',
  professionalClearance: false,
  priorities: [],
  preferredSplit: 'auto',
  updatedAt: new Date(NOW).toISOString(),
};

function entry(id = 'floor-press', count = 2, completed = false): SessionExercise {
  return {
    exerciseId: id,
    exerciseName: getExercise(id).name,
    prescription: { exerciseId: id, sets: count, repsMin: 8, repsMax: 12, rir: 3, restSeconds: 90 },
    sets: Array.from({ length: count }, (_, index) => ({
      id: `set-${index}`,
      weight: 10,
      reps: completed ? 10 : 0,
      rir: 3,
      technique: completed,
      pain: false,
      completed,
    })),
  };
}
function draft(entries = [entry()]): Session {
  return {
    id: 'draft',
    planId: 'plan',
    dayId: 'day',
    name: 'Sesión',
    startedAt: new Date(NOW).toISOString(),
    status: 'active',
    elapsedSeconds: 0,
    runningSince: NOW,
    difficulty: 0,
    discomfort: '',
    readiness: 'good',
    exercises: entries,
  };
}
function previous(
  id: string,
  count: number,
  hoursAgo = 72,
  overrides: Partial<Session> = {},
): Session {
  return {
    ...draft([entry(id, count, true)]),
    id: `previous-${hoursAgo}`,
    status: 'finished',
    startedAt: new Date(NOW - (hoursAgo + 1) * HOUR).toISOString(),
    finishedAt: new Date(NOW - hoursAgo * HOUR).toISOString(),
    ...overrides,
  };
}

describe('presupuesto para una serie adicional', () => {
  it('protege los minutos de caminata incluso si el resto de la sesión permite otra serie', () => {
    const current = draft();
    const p = { ...profile, minutes: 20 };
    expect(checkAdditionalSet(current, 0, p, [], NOW, 0).recommended).toBe(true);
    expect(checkAdditionalSet(current, 0, p, [], NOW, 10)).toMatchObject({
      allowed: true,
      recommended: false,
      reason: expect.stringContaining('10 min reservados'),
    });
    expect(checkAdditionalSet(current, 0, p, [], NOW, 7.5).recommended).toBe(true);
  });
  it('avisa sin bloquear si la caminata registrada ya supera el tiempo del perfil', () => {
    expect(checkAdditionalSet(draft(), 0, profile, [], NOW, 90)).toMatchObject({
      allowed: true,
      recommended: false,
      reason: expect.stringContaining('90 min reservados'),
    });
  });
  it('rechaza reservas de caminata inválidas', () => {
    for (const reserved of [-1, Number.NaN, Number.POSITIVE_INFINITY, 301])
      expect(checkAdditionalSet(draft(), 0, profile, [], NOW, reserved).allowed).toBe(false);
  });
  it.each(['intermediate', 'advanced'] as const)(
    'permite dos series normales de %s sin confundirlas con un recorte',
    (level) => {
      const current = draft([entry('cable-curl', 2)]);
      expect(checkAdditionalSet(current, 0, { ...profile, level }, [], NOW).recommended).toBe(true);
      current.exercises[0].prescription.reduced = true;
      expect(checkAdditionalSet(current, 0, { ...profile, level }, [], NOW)).toMatchObject({
        allowed: true,
        recommended: false,
        reason: expect.stringContaining('dosis reducida'),
      });
    },
  );

  it('permite agregar con presupuesto sin inventar datos ni mutar el borrador', () => {
    const current = draft();
    const before = structuredClone(current);
    expect(checkAdditionalSet(current, 0, profile, [], NOW).recommended).toBe(true);
    expect(current).toEqual(before);
  });
  it('reserva series pendientes de todos los ejercicios y advierte al exceder el tope', () => {
    const current = draft([entry('floor-press', 2), entry('chest-press', 2)]);
    const history = [previous('dumbbell-bench', 6)];
    const result = checkAdditionalSet(current, 0, profile, history, NOW);
    expect(result).toMatchObject({ allowed: true, recommended: false });
    expect(result.reason).toContain('Pecho');
    expect(result.reason).toContain('pendiente');
  });
  it('avisa si la serie excede el tiempo sin agotar el volumen muscular', () => {
    const current = draft([entry('floor-press', 4)]);
    const before = structuredClone(current);
    expect(checkAdditionalSet(current, 0, { ...profile, minutes: 15 }, [], NOW)).toMatchObject({
      allowed: true,
      recommended: false,
      reason: expect.stringContaining('15 minutos'),
    });
    expect(current).toEqual(before);
    expect(checkAdditionalSet(current, 0, { ...profile, minutes: 20 }, [], NOW).recommended).toBe(
      true,
    );
  });
  it('incluye el descanso y la serie larga de otro ejercicio Bilbo en el tiempo', () => {
    const special = entry('chest-press', 2);
    special.prescription.method = 'bilbo';
    special.prescription.methodVersion = 1;
    const current = draft([entry('cable-curl', 2), special]);
    const p = { ...profile, level: 'intermediate' as const, minutes: 20 };
    expect(checkAdditionalSet(current, 0, p, [], NOW)).toMatchObject({
      allowed: true,
      recommended: false,
      reason: expect.stringContaining('20 minutos'),
    });
    special.prescription.method = 'standard';
    expect(checkAdditionalSet(current, 0, p, [], NOW).recommended).toBe(true);
  });
  it('cuenta el trabajo secundario incluso si el principal tiene presupuesto', () => {
    const current = draft();
    const history = [previous('cable-triceps', 6), previous('band-triceps', 3, 84)];
    expect(checkAdditionalSet(current, 0, profile, history, NOW)).toMatchObject({
      allowed: true,
      recommended: false,
      reason: expect.stringContaining('Tríceps'),
    });
  });
  it('permite llegar exactamente al límite y avisa en la siguiente serie', () => {
    const history = [previous('dumbbell-bench', 6), previous('floor-press', 1, 96)];
    const current = draft();
    expect(checkAdditionalSet(current, 0, profile, history, NOW).recommended).toBe(true);
    current.exercises[0].sets.push({ ...current.exercises[0].sets[0], id: 'extra' });
    expect(checkAdditionalSet(current, 0, profile, history, NOW)).toMatchObject({
      allowed: true,
      recommended: false,
    });
  });
  it('descuenta series retiradas del borrador sin ignorar las completadas', () => {
    const current = draft([entry('floor-press', 2, true)]);
    current.exercises[0].sets.pop();
    expect(
      checkAdditionalSet(
        current,
        0,
        profile,
        [previous('dumbbell-bench', 6), previous('floor-press', 2, 96)],
        NOW,
      ).recommended,
    ).toBe(true);
  });
  it.each(['tired', 'poor'] as const)(
    'permite registrar con aviso por preparación %s',
    (readiness) => {
      expect(checkAdditionalSet({ ...draft(), readiness }, 0, profile, [], NOW)).toMatchObject({
        allowed: true,
        recommended: false,
      });
    },
  );
  it('avisa al agregar sobre una prescripción recortada o en descarga', () => {
    expect(checkAdditionalSet(draft([entry('floor-press', 1)]), 0, profile, [], NOW)).toMatchObject(
      { allowed: true, recommended: false },
    );
    const recovery = draft();
    recovery.exercises[0].prescription.rir = 4;
    expect(checkAdditionalSet(recovery, 0, profile, [], NOW)).toMatchObject({
      allowed: true,
      recommended: false,
    });
  });
  it.each([0, 23, 24, 47.99])('advierte al repetir principales recientes de hace %sh', (hours) => {
    expect(
      checkAdditionalSet(draft(), 0, profile, [previous('chest-press', 1, hours)], NOW),
    ).toMatchObject({
      allowed: true,
      recommended: false,
      reason: expect.stringContaining('48 horas'),
    });
  });
  it('a las 48 horas usa el presupuesto sin afirmar recuperación fisiológica', () => {
    expect(
      checkAdditionalSet(draft(), 0, profile, [previous('chest-press', 1, 48)], NOW).recommended,
    ).toBe(true);
  });
  it('ignora futuros, más de siete días, sesiones sin finalizar y series no realizadas', () => {
    const incomplete = previous('floor-press', 6, 1);
    incomplete.exercises[0].sets.forEach((set) => {
      set.completed = false;
    });
    const history = [
      previous('floor-press', 6, -1),
      previous('floor-press', 6, 168),
      previous('floor-press', 6, 1, { status: 'paused' }),
      incomplete,
    ];
    expect(checkAdditionalSet(draft(), 0, profile, history, NOW).recommended).toBe(true);
  });
  it('no deja agregar con molestias, pausa o seis series existentes', () => {
    expect(
      checkAdditionalSet({ ...draft(), discomfort: 'Molestia' }, 0, profile, [], NOW).allowed,
    ).toBe(false);
    const pain = draft();
    pain.exercises[0].sets[0].pain = true;
    expect(checkAdditionalSet(pain, 0, profile, [], NOW).allowed).toBe(false);
    expect(checkAdditionalSet({ ...draft(), status: 'paused' }, 0, profile, [], NOW).allowed).toBe(
      false,
    );
    expect(checkAdditionalSet(draft([entry('floor-press', 6)]), 0, profile, [], NOW).allowed).toBe(
      false,
    );
  });
  it('aplica el presupuesto del nivel y rechaza índices inválidos', () => {
    const advanced = { ...profile, level: 'advanced' as const };
    const current = draft([entry('floor-press', 3)]);
    expect(
      checkAdditionalSet(
        current,
        0,
        advanced,
        [previous('chest-press', 6), previous('floor-press', 6, 84)],
        NOW,
      ).allowed,
    ).toBe(true);
    expect(checkAdditionalSet(current, 9, advanced, [], NOW).allowed).toBe(false);
  });
});
