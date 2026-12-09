import { describe, expect, it } from 'vitest';
import { calculateSessionVolume, VOLUME_CAPS } from './engine';
import { getExercise } from './exercises';
import { prepareSession } from './session';
import { EQUIPMENT, type Plan, type Prescription, type Session } from './types';

const NOW = Date.parse('2026-12-09T12:00:00.000Z');
const HOUR = 60 * 60 * 1000;
const iso = (hoursAgo: number) => new Date(NOW - hoursAgo * HOUR).toISOString();
const prescription = (exerciseId = 'dumbbell-bench', sets = 3): Prescription => ({
  exerciseId,
  sets,
  repsMin: 8,
  repsMax: 12,
  rir: 2,
  restSeconds: 90,
});

function plan(prescriptions = [prescription()]): Plan {
  return {
    id: 'plan',
    name: 'Prueba',
    split: 'Full Body',
    createdAt: iso(200),
    reviewAt: iso(-1000),
    deload: false,
    profileSnapshot: {
      id: 'profile',
      name: 'Persona',
      age: 30,
      height: 170,
      initialWeight: 70,
      currentWeight: 70,
      level: 'beginner',
      days: 3,
      minutes: 60,
      goal: 'muscle',
      equipment: [...EQUIPMENT],
      limitations: [],
      limitationNotes: '',
      professionalClearance: false,
      priorities: [],
      preferredSplit: 'auto',
      updatedAt: iso(200),
    },
    days: [
      {
        id: 'day',
        name: 'Sesión',
        kind: 'strength',
        weekday: 0,
        exercises: prescriptions,
        estimatedMinutes: 30,
        note: '',
      },
    ],
    warnings: [],
    rationale: [],
  };
}

function completed(
  exerciseId: string,
  count: number,
  hoursAgo = 72,
  overrides: Partial<Session> = {},
): Session {
  const exercise = getExercise(exerciseId);
  return {
    id: crypto.randomUUID(),
    planId: 'old-plan',
    dayId: 'old-day',
    name: 'Anterior',
    startedAt: iso(hoursAgo + 1),
    finishedAt: iso(hoursAgo),
    status: 'finished',
    elapsedSeconds: 3600,
    difficulty: 6,
    discomfort: '',
    readiness: 'good',
    exercises: [
      {
        exerciseId,
        exerciseName: exercise.name,
        prescription: prescription(exerciseId, count),
        sets: Array.from({ length: count }, () => ({
          id: crypto.randomUUID(),
          weight: 20,
          reps: 10,
          rir: 2,
          completed: true,
          technique: true,
          pain: false,
        })),
      },
    ],
    ...overrides,
  };
}

function accumulated(exerciseId: string, count: number): Session[] {
  return Array.from({ length: Math.ceil(count / 6) }, (_, index) =>
    completed(exerciseId, Math.min(6, count - index * 6), 72 + index * 12),
  );
}

describe('preparar una sesión con datos reales', () => {
  it('crea una sesión activa sin inventar cargas, repeticiones, técnica o dificultad', () => {
    const current = plan();
    const result = prepareSession(current, current.days[0], [], 'good', NOW);
    expect(result.warnings).toEqual([]);
    expect(result.session).toMatchObject({
      status: 'active',
      startedAt: iso(0),
      runningSince: NOW,
      elapsedSeconds: 0,
      difficulty: 0,
    });
    const sets = result.session!.exercises[0].sets;
    expect(sets).toHaveLength(3);
    expect(new Set(sets.map((set) => set.id)).size).toBe(3);
    expect(
      sets.every(
        (set) =>
          set.weight === 0 &&
          set.reps === 0 &&
          set.rir === 2 &&
          !set.completed &&
          !set.technique &&
          !set.pain,
      ),
    ).toBe(true);
  });

  it('no cambia el programa ni las sesiones históricas al reducir una prescripción', () => {
    const current = plan();
    const history = [completed('dumbbell-bench', 2, 30)];
    const before = structuredClone({ current, history });
    const result = prepareSession(current, current.days[0], history, 'good', NOW);
    expect(result.session!.exercises[0].prescription.sets).toBe(1);
    expect({ current, history }).toEqual(before);
    result.session!.exercises[0].prescription.repsMax = 100;
    expect(current.days[0].exercises[0].repsMax).toBe(12);
  });

  it.each(['beginner', 'intermediate', 'advanced'] as const)(
    'recorta usando el volumen realmente realizado y el tope %s',
    (level) => {
      const current = plan();
      current.profileSnapshot.level = level;
      const history = accumulated('dumbbell-bench', VOLUME_CAPS[level] - 1);
      const result = prepareSession(current, current.days[0], history, 'good', NOW);
      expect(result.session!.exercises[0].prescription.sets).toBe(1);
      expect(result.warnings.some((message) => message.includes('siete días'))).toBe(true);
    },
  );

  it('respeta el presupuesto de secundarios aunque el músculo principal tenga espacio', () => {
    const current = plan();
    // Tríceps es principal de la extensión; el press agrega 0,5 por serie a tríceps.
    const tricepsExercise = getExercise('cable-triceps');
    expect(tricepsExercise.primary).toContain('triceps');
    const history = accumulated(tricepsExercise.id, 9);
    const result = prepareSession(current, current.days[0], history, 'good', NOW);
    expect(result.session!.exercises[0].prescription.sets).toBe(2);
  });

  it('reserva el presupuesto entre ejercicios de la nueva sesión', () => {
    const current = plan([prescription('dumbbell-bench', 3), prescription('floor-press', 3)]);
    const result = prepareSession(
      current,
      current.days[0],
      [completed('dumbbell-bench', 6)],
      'good',
      NOW,
    );
    expect(result.session!.exercises.map((item) => item.prescription.sets)).toEqual([3, 1]);
  });

  it('si el tope ya está completo omite esa zona pero permite una no implicada', () => {
    const current = plan([prescription('dumbbell-bench'), prescription('standing-calf')]);
    const result = prepareSession(
      current,
      current.days[0],
      accumulated('dumbbell-bench', 11),
      'good',
      NOW,
    );
    expect(result.session!.exercises.map((item) => item.exerciseId)).toEqual(['standing-calf']);
  });

  it('omite sesiones futuras, antiguas, sin finalizar y series no completadas o inválidas', () => {
    const current = plan();
    const invalidSeries = completed('dumbbell-bench', 3);
    invalidSeries.exercises[0].sets[0].completed = false;
    invalidSeries.exercises[0].sets[1].reps = 0;
    invalidSeries.exercises[0].sets[2].weight = -1;
    const history = [
      completed('dumbbell-bench', 10, -1),
      completed('dumbbell-bench', 10, 168),
      completed('dumbbell-bench', 10, 1, { status: 'paused' }),
      invalidSeries,
      completed('dumbbell-bench', 10, 1, { finishedAt: undefined }),
    ];
    expect(
      prepareSession(current, current.days[0], history, 'good', NOW).session!.exercises[0].sets,
    ).toHaveLength(3);
  });

  it('usa la fecha de finalización para el período y no la de inicio', () => {
    const current = plan();
    const history = accumulated('dumbbell-bench', 9).map((session) => ({
      ...session,
      startedAt: iso(200),
    }));
    expect(
      prepareSession(current, current.days[0], history, 'good', NOW).session!.exercises[0].sets,
    ).toHaveLength(1);
  });

  it('no prepara fuerza si no queda presupuesto', () => {
    const current = plan();
    const result = prepareSession(
      current,
      current.days[0],
      accumulated('dumbbell-bench', 10),
      'good',
      NOW,
    );
    expect(result.session).toBeNull();
    expect(result.warnings.join(' ')).toContain('recuperación o descanso');
  });
});

describe('recuperación declarada y registros recientes', () => {
  it('preparación pobre no crea una sesión de fuerza', () => {
    const current = plan();
    const result = prepareSession(current, current.days[0], [], 'poor', NOW);
    expect(result.session).toBeNull();
    expect(result.warnings.join(' ')).toContain('descanso');
  });

  it('cansancio reduce a la mitad redondeando arriba y eleva RIR', () => {
    const current = plan();
    const result = prepareSession(current, current.days[0], [], 'tired', NOW);
    expect(result.session!.exercises[0].prescription).toMatchObject({ sets: 2, rir: 4 });
    expect(
      result.session!.exercises[0].sets.every((set) => set.weight === 0 && set.rir === 4),
    ).toBe(true);
  });

  it('menos de 24 horas impide repetir un principal y mantiene una zona distinta', () => {
    const current = plan([prescription('dumbbell-bench'), prescription('standing-calf')]);
    const result = prepareSession(
      current,
      current.days[0],
      [completed('floor-press', 2, 23)],
      'good',
      NOW,
    );
    expect(result.session!.exercises.map((item) => item.exerciseId)).toEqual(['standing-calf']);
    expect(result.warnings.join(' ')).toContain('menos de 24 horas');
  });

  it('si todos los principales se repiten antes de 24 horas devuelve recuperación', () => {
    const current = plan();
    expect(
      prepareSession(current, current.days[0], [completed('floor-press', 2, 0)], 'good', NOW)
        .session,
    ).toBeNull();
  });

  it.each([24, 36, 47.99])('entre 24 y 48 horas (%sh) limita a una serie con RIR4', (hours) => {
    const current = plan();
    const result = prepareSession(
      current,
      current.days[0],
      [completed('floor-press', 2, hours)],
      'good',
      NOW,
    );
    expect(result.session!.exercises[0].prescription).toMatchObject({ sets: 1, rir: 4 });
  });

  it('a las 48 horas conserva el plan dentro del presupuesto sin afirmar recuperación', () => {
    const current = plan();
    const result = prepareSession(
      current,
      current.days[0],
      [completed('floor-press', 2, 48)],
      'good',
      NOW,
    );
    expect(result.session!.exercises[0].prescription).toEqual(current.days[0].exercises[0]);
  });

  it.each(['texto', 'marca'] as const)(
    'molestias recientes (%s) bloquean fuerza aunque la serie esté incompleta',
    (mode) => {
      const current = plan([prescription('standing-calf')]);
      const history = [completed('dumbbell-bench', 1, 12)];
      history[0].exercises[0].sets[0].completed = false;
      if (mode === 'texto') history[0].discomfort = 'Molestia en hombro';
      else history[0].exercises[0].sets[0].pain = true;
      const result = prepareSession(current, current.days[0], history, 'good', NOW);
      expect(result.session).toBeNull();
      expect(result.warnings.join(' ')).toContain('orientación profesional');
    },
  );

  it('un síntoma antiguo no bloquea toda la app indefinidamente', () => {
    const current = plan([prescription('standing-calf')]);
    const history = [completed('dumbbell-bench', 1, 25, { discomfort: 'Molestia anterior' })];
    expect(prepareSession(current, current.days[0], history, 'good', NOW).session).not.toBeNull();
  });

  it('un día de recuperación y un día ajeno no crean fuerza', () => {
    const current = plan();
    expect(
      prepareSession(current, { ...current.days[0], kind: 'recovery' }, [], 'good', NOW).session,
    ).toBeNull();
    expect(
      prepareSession(current, { ...current.days[0], id: 'missing' }, [], 'good', NOW).session,
    ).toBeNull();
  });

  it('la sesión propuesta nunca cuenta como trabajo realizado', () => {
    const current = plan();
    const result = prepareSession(current, current.days[0], [], 'good', NOW);
    expect(
      Object.values(calculateSessionVolume([result.session!])).every((value) => value === 0),
    ).toBe(true);
  });
});
