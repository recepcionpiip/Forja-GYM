import { describe, expect, it } from 'vitest';
import { calculateSessionVolume, recommendProgression, VOLUME_CAPS } from './engine';
import { getExercise } from './exercises';
import {
  applyTrainingMethod,
  getSetTarget,
  methodAvailability,
  methodMinutes,
  methodOf,
} from './methods';
import { checkAdditionalSet } from './set-budget';
import {
  EQUIPMENT,
  type LoggedSet,
  type Prescription,
  type Profile,
  type Session,
  type SessionExercise,
} from './types';

const NOW = Date.parse('2026-12-09T12:00:00.000Z');
const DAY = 24 * 60 * 60 * 1000;
const iso = (daysAgo: number) => new Date(NOW - daysAgo * DAY).toISOString();
const METHODS = ['ladder', 'bilbo'] as const;

function profile(overrides: Partial<Profile> = {}): Profile {
  return {
    id: 'person',
    name: 'Alex',
    age: 30,
    height: 175,
    initialWeight: 75,
    currentWeight: 75,
    level: 'intermediate',
    days: 5,
    minutes: 60,
    goal: 'muscle',
    equipment: [...EQUIPMENT],
    limitations: [],
    limitationNotes: '',
    professionalClearance: false,
    priorities: [],
    preferredSplit: 'auto',
    updatedAt: iso(0),
    ...overrides,
  };
}

function entry(
  exerciseId = 'chest-press',
  overrides: Partial<Prescription> = {},
  completed = false,
): SessionExercise {
  const prescription: Prescription = {
    exerciseId,
    sets: 3,
    repsMin: 8,
    repsMax: 12,
    rir: 2,
    restSeconds: 90,
    ...overrides,
  };
  return {
    exerciseId,
    exerciseName: getExercise(exerciseId).name,
    prescription,
    sets: Array.from({ length: prescription.sets }, (_, index) => ({
      id: `${exerciseId}-${index}`,
      weight: completed ? 20 : 0,
      reps: completed ? 12 : 0,
      rir: prescription.rir,
      completed,
      technique: completed,
      pain: false,
    })),
  };
}

function draft(entries = [entry()], overrides: Partial<Session> = {}): Session {
  return {
    id: 'draft',
    planId: 'plan',
    dayId: 'day',
    name: 'Sesión',
    startedAt: iso(0),
    status: 'active',
    elapsedSeconds: 0,
    runningSince: NOW,
    difficulty: 0,
    discomfort: '',
    readiness: 'good',
    exercises: entries,
    ...overrides,
  };
}

function completed(
  daysAgo: number,
  entries = [entry('chest-press', {}, true)],
  overrides: Partial<Session> = {},
): Session {
  return draft(entries, {
    id: `finished-${daysAgo}-${entries.map((e) => e.exerciseId).join('-')}`,
    status: 'finished',
    startedAt: iso(daysAgo + 1 / 24),
    finishedAt: iso(daysAgo),
    runningSince: undefined,
    elapsedSeconds: 3600,
    difficulty: 7,
    ...overrides,
  });
}

const cleanHistory = (exerciseId = 'chest-press') =>
  [8, 10].map((daysAgo) => completed(daysAgo, [entry(exerciseId, {}, true)]));

function volumeHistory(exerciseId: string, sets: number): Session[] {
  return Array.from({ length: Math.ceil(sets / 6) }, (_, index) =>
    completed(3 + index / 2, [entry(exerciseId, { sets: Math.min(6, sets - index * 6) }, true)]),
  );
}

describe('elegibilidad explícita de métodos optativos', () => {
  it.each(METHODS)('permite %s con dos exposiciones buenas y equipo compatible', (method) => {
    for (const level of ['intermediate', 'advanced'] as const) {
      expect(
        methodAvailability(method, draft(), 0, profile({ level }), cleanHistory(), NOW),
      ).toMatchObject({ allowed: true });
    }
  });

  it.each(METHODS)('rechaza %s en principiantes, menores y limitaciones declaradas', (method) => {
    const profiles: Profile[] = [
      profile({ level: 'beginner' }),
      profile({ age: 17 }),
      profile({ limitations: ['shoulder'], professionalClearance: true }),
      profile({ limitationNotes: 'Revisión de una lesión', professionalClearance: true }),
    ];
    for (const person of profiles)
      expect(methodAvailability(method, draft(), 0, person, cleanHistory(), NOW).allowed).toBe(
        false,
      );
  });

  it.each(METHODS)('requiere equipo real disponible para %s', (method) => {
    expect(
      methodAvailability(
        method,
        draft(),
        0,
        profile({ equipment: ['bodyweight'] }),
        cleanHistory(),
        NOW,
      ).allowed,
    ).toBe(false);
  });

  it('ofrece escalera en poleas conocidas y limita Bilbo al press en máquina', () => {
    const current = draft([entry('cable-curl')]);
    const history = cleanHistory('cable-curl');
    expect(methodAvailability('ladder', current, 0, profile(), history, NOW).allowed).toBe(true);
    expect(methodAvailability('bilbo', current, 0, profile(), history, NOW).allowed).toBe(false);
    for (const exerciseId of ['dumbbell-bench', 'plank']) {
      const session = draft([entry(exerciseId)]);
      for (const method of METHODS)
        expect(
          methodAvailability(method, session, 0, profile(), cleanHistory(exerciseId), NOW).allowed,
        ).toBe(false);
    }
  });

  it.each(['tired', 'poor'] as const)('rechaza métodos con recuperación %s', (readiness) => {
    for (const method of METHODS)
      expect(
        methodAvailability(
          method,
          draft(undefined, { readiness }),
          0,
          profile(),
          cleanHistory(),
          NOW,
        ).allowed,
      ).toBe(false);
  });

  it('detecta molestias de sesión o de otro ejercicio antes de elegir un método', () => {
    const current = draft([entry(), entry('leg-curl')]);
    current.exercises[1].sets[0].pain = true;
    expect(methodAvailability('ladder', current, 0, profile(), cleanHistory(), NOW).allowed).toBe(
      false,
    );
    expect(
      methodAvailability(
        'bilbo',
        draft(undefined, { discomfort: 'Molestia' }),
        0,
        profile(),
        cleanHistory(),
        NOW,
      ).allowed,
    ).toBe(false);
  });

  it.each([0, 1, 1.999])('bloquea músculo principal trabajado hace %s días', (daysAgo) => {
    const history = [...cleanHistory(), completed(daysAgo, [entry('dumbbell-bench', {}, true)])];
    expect(methodAvailability('ladder', draft(), 0, profile(), history, NOW).allowed).toBe(false);
  });

  it('a las 48 horas permite evaluar presupuesto sin afirmar recuperación fisiológica', () => {
    const history = [...cleanHistory(), completed(2, [entry('dumbbell-bench', {}, true)])];
    expect(methodAvailability('ladder', draft(), 0, profile(), history, NOW).allowed).toBe(true);
  });

  it('bloquea dolor reciente incluso en otro grupo muscular', () => {
    const painful = completed(0.5, [entry('leg-curl', {}, true)]);
    painful.exercises[0].sets[0].pain = true;
    expect(
      methodAvailability('bilbo', draft(), 0, profile(), [...cleanHistory(), painful], NOW).allowed,
    ).toBe(false);
  });

  it.each([{ reduced: true }, { rir: 4 }, { sets: 1 }] satisfies Partial<Prescription>[])(
    'conserva una prescripción reducida: %j',
    (prescription) => {
      for (const method of METHODS)
        expect(
          methodAvailability(
            method,
            draft([entry('chest-press', prescription)]),
            0,
            profile(),
            cleanHistory(),
            NOW,
          ).allowed,
        ).toBe(false);
    },
  );

  it.each(['add', 'remove'] as const)(
    'impide cambiar método después de %s una serie',
    (operation) => {
      const current = draft();
      if (operation === 'add')
        current.exercises[0].sets.push({ ...current.exercises[0].sets[0], id: 'extra' });
      else current.exercises[0].sets.pop();
      expect(methodAvailability('ladder', current, 0, profile(), cleanHistory(), NOW).allowed).toBe(
        false,
      );
    },
  );

  it('requiere dos exposiciones finalizadas dentro de los últimos 90 días', () => {
    for (const history of [
      [],
      [completed(8)],
      [completed(91), completed(100)],
      [completed(-1), completed(10)],
      [completed(8, undefined, { status: 'paused' }), completed(10)],
      [completed(8, undefined, { finishedAt: undefined }), completed(10)],
    ])
      expect(methodAvailability('bilbo', draft(), 0, profile(), history, NOW).allowed).toBe(false);
  });

  it.each([
    { completed: false },
    { technique: false },
    { pain: true },
    { rir: 1 },
    { reps: 0 },
    { weight: -1 },
  ] satisfies Partial<LoggedSet>[])(
    'no ignora una última exposición insuficiente: %j',
    (change) => {
      const history = [completed(8), completed(10), completed(12)];
      Object.assign(history[0].exercises[0].sets[0], change);
      expect(methodAvailability('ladder', draft(), 0, profile(), history, NOW).allowed).toBe(false);
    },
  );

  it('rechaza un ejercicio histórico incompleto aunque todas las series restantes estén marcadas', () => {
    const history = cleanHistory();
    history[0].exercises[0].sets.pop();
    expect(methodAvailability('bilbo', draft(), 0, profile(), history, NOW).allowed).toBe(false);
  });

  it.each([
    { readiness: 'tired' },
    { readiness: 'poor' },
    { difficulty: 9 },
    { discomfort: 'Molestia anterior' },
  ] satisfies Partial<Session>[])('requiere dos exposiciones bien toleradas: %j', (change) => {
    expect(
      methodAvailability(
        'bilbo',
        draft(),
        0,
        profile(),
        [completed(8, undefined, change), completed(10)],
        NOW,
      ).allowed,
    ).toBe(false);
  });

  it('permite sólo un ejercicio especial por sesión aunque otro también tenga historial', () => {
    const current = draft([entry(), entry('cable-curl')]);
    const history = [...cleanHistory(), ...cleanHistory('cable-curl')];
    const changed = applyTrainingMethod('bilbo', current, 0, profile(), history, NOW);
    expect(methodAvailability('ladder', changed, 1, profile(), history, NOW)).toMatchObject({
      allowed: false,
      reason: expect.stringContaining('máximo un'),
    });
  });

  it('rechaza sesión inactiva, índice inexistente, tiempo inválido y reselección', () => {
    for (const status of ['paused', 'finished'] as const)
      expect(
        methodAvailability('bilbo', draft(undefined, { status }), 0, profile(), cleanHistory(), NOW)
          .allowed,
      ).toBe(false);
    expect(methodAvailability('ladder', draft(), 99, profile(), cleanHistory(), NOW).allowed).toBe(
      false,
    );
    expect(
      methodAvailability('ladder', draft(), 0, profile(), cleanHistory(), Number.NaN).allowed,
    ).toBe(false);
    const changed = applyTrainingMethod('ladder', draft(), 0, profile(), cleanHistory(), NOW);
    expect(methodAvailability('ladder', changed, 0, profile(), cleanHistory(), NOW).allowed).toBe(
      false,
    );
  });
});

describe('volumen y tiempo reservados por el método', () => {
  it.each(METHODS)('protege la caminata al comprobar y aplicar %s', (method) => {
    const current = draft();
    const p = profile({ minutes: 20 });
    expect(methodAvailability(method, current, 0, p, cleanHistory(), NOW, 0).allowed).toBe(true);
    expect(methodAvailability(method, current, 0, p, cleanHistory(), NOW, 15)).toMatchObject({
      allowed: false,
      reason: expect.stringContaining('caminata reservada'),
    });
    const before = structuredClone(current);
    expect(() => applyTrainingMethod(method, current, 0, p, cleanHistory(), NOW, 15)).toThrow(
      'caminata reservada',
    );
    expect(current).toEqual(before);
  });
  it('no restaura series originales ignorando los minutos reservados', () => {
    const special = applyTrainingMethod('ladder', draft(), 0, profile(), cleanHistory(), NOW);
    expect(
      methodAvailability('standard', special, 0, profile({ minutes: 20 }), [], NOW).allowed,
    ).toBe(true);
    expect(
      methodAvailability('standard', special, 0, profile({ minutes: 20 }), [], NOW, 10),
    ).toMatchObject({ allowed: false, reason: expect.stringContaining('caminata reservada') });
    expect(() =>
      applyTrainingMethod('standard', special, 0, profile({ minutes: 20 }), [], NOW, 10),
    ).toThrow('caminata reservada');
  });
  it('rechaza reservas inválidas sin mutar ni convertir el ejercicio', () => {
    for (const reserved of [-1, Number.NaN, Number.POSITIVE_INFINITY, 61])
      expect(
        methodAvailability('ladder', draft(), 0, profile(), cleanHistory(), NOW, reserved).allowed,
      ).toBe(false);
  });
  it.each(['intermediate', 'advanced'] as const)(
    'respeta el límite semanal de %s y reserva cinco tramos',
    (level) => {
      const person = profile({ level });
      const history = [
        ...cleanHistory(),
        ...volumeHistory('dumbbell-bench', VOLUME_CAPS[level] - 5),
      ];
      expect(methodAvailability('ladder', draft(), 0, person, history, NOW).allowed).toBe(true);
      const extra = completed(6, [entry('floor-press', { sets: 1 }, true)]);
      expect(
        methodAvailability('ladder', draft(), 0, person, [...history, extra], NOW),
      ).toMatchObject({
        allowed: false,
        reason: expect.stringContaining('Pecho'),
      });
    },
  );

  it('reserva también el trabajo todavía pendiente de otros ejercicios', () => {
    const history = [...cleanHistory(), ...volumeHistory('dumbbell-bench', 11)];
    const current = draft([entry(), entry('floor-press', { sets: 1 })]);
    expect(methodAvailability('ladder', current, 0, profile(), history, NOW)).toMatchObject({
      allowed: false,
      reason: expect.stringContaining('pendiente'),
    });
  });

  it('bloquea por estímulo indirecto de tríceps aunque pecho tenga presupuesto', () => {
    const history = [...cleanHistory(), ...volumeHistory('cable-triceps', 14)];
    expect(methodAvailability('ladder', draft(), 0, profile(), history, NOW)).toMatchObject({
      allowed: false,
      reason: expect.stringContaining('Tríceps'),
    });
  });

  it('Bilbo reemplaza la primera serie y no agrega una unidad oculta de volumen', () => {
    const history = [...cleanHistory(), ...volumeHistory('dumbbell-bench', 13)];
    expect(methodAvailability('bilbo', draft(), 0, profile(), history, NOW).allowed).toBe(true);
    const changed = applyTrainingMethod('bilbo', draft(), 0, profile(), history, NOW);
    expect(changed.exercises[0].sets).toHaveLength(3);
  });

  it('ignora volumen futuro, vencido y no finalizado sin fabricar exposiciones válidas', () => {
    const history = [
      ...cleanHistory(),
      completed(-1, [entry('dumbbell-bench', { sets: 6 }, true)]),
      completed(7, [entry('dumbbell-bench', { sets: 6 }, true)]),
      completed(0.5, [entry('dumbbell-bench', { sets: 6 }, true)], { status: 'paused' }),
    ];
    expect(methodAvailability('ladder', draft(), 0, profile(), history, NOW).allowed).toBe(true);
  });

  it('cuenta cada tramo completado de una escalera en el historial semanal', () => {
    const changed = applyTrainingMethod('ladder', draft(), 0, profile(), cleanHistory(), NOW);
    changed.exercises[0].sets.forEach((set, index) =>
      Object.assign(set, { completed: true, reps: index + 3, weight: 10, technique: true }),
    );
    const finished = { ...changed, status: 'finished' as const, finishedAt: iso(0) };
    expect(calculateSessionVolume([finished])).toMatchObject({ pecho: 5, triceps: 2.5 });
    changed.exercises[0].sets[4].completed = false;
    expect(calculateSessionVolume([finished])).toMatchObject({ pecho: 4, triceps: 2 });
  });

  it('incluye serie larga, descansos y preparación en el límite de tiempo de Bilbo', () => {
    expect(
      methodAvailability('bilbo', draft(), 0, profile({ minutes: 15 }), cleanHistory(), NOW),
    ).toMatchObject({ allowed: false, reason: expect.stringContaining('duración') });
    expect(
      methodAvailability('bilbo', draft(), 0, profile({ minutes: 16 }), cleanHistory(), NOW)
        .allowed,
    ).toBe(true);
  });

  it('incluye los demás ejercicios al presupuestar la escalera', () => {
    const current = draft([entry(), entry('machine-row', { sets: 2 })]);
    expect(
      methodAvailability('ladder', current, 0, profile({ minutes: 15 }), cleanHistory(), NOW),
    ).toMatchObject({ allowed: false, reason: expect.stringContaining('duración') });
    expect(
      methodAvailability('ladder', current, 0, profile({ minutes: 16 }), cleanHistory(), NOW)
        .allowed,
    ).toBe(true);
  });
});

describe('metas, datos reales y restauración', () => {
  it('conserva prescripciones anteriores sin método como tradicionales', () => {
    const prescription = entry().prescription;
    expect(methodOf(prescription)).toBe('standard');
    expect(getSetTarget(prescription, 0)).toMatchObject({
      repsMin: 8,
      repsMax: 12,
      restSeconds: 90,
    });
  });

  it('define una sola escalera de 25 repeticiones, 15 segundos internos y 90 al final', () => {
    const changed = applyTrainingMethod('ladder', draft(), 0, profile(), cleanHistory(), NOW);
    const prescription = changed.exercises[0].prescription;
    const targets = changed.exercises[0].sets.map((_, index) => getSetTarget(prescription, index));
    expect(targets.map((target) => target.repsMin)).toEqual([3, 4, 5, 6, 7]);
    expect(targets.map((target) => target.repsMax)).toEqual([3, 4, 5, 6, 7]);
    expect(targets.map((target) => target.restSeconds)).toEqual([15, 15, 15, 15, 90]);
    expect(methodMinutes(prescription)).toBe(4.75);
  });

  it('Bilbo cambia sólo las metas de la primera serie y deja las siguientes convencionales', () => {
    const changed = applyTrainingMethod('bilbo', draft(), 0, profile(), cleanHistory(), NOW);
    const prescription = changed.exercises[0].prescription;
    expect(getSetTarget(prescription, 0)).toMatchObject({
      repsMin: 15,
      repsMax: 50,
      restSeconds: 180,
    });
    for (const index of [1, 2])
      expect(getSetTarget(prescription, index)).toMatchObject({
        repsMin: 8,
        repsMax: 12,
        restSeconds: 90,
      });
    expect(methodMinutes(prescription)).toBeCloseTo(10.7);
  });

  it.each(METHODS)(
    'aplica %s sin inventar rendimiento ni mutar sesión, perfil o historial',
    (method) => {
      const current = draft([entry(), entry('machine-row')], { restEndsAt: NOW + 90_000 });
      const history = cleanHistory();
      const person = profile();
      const before = structuredClone({ current, history, person });
      const result = applyTrainingMethod(method, current, 0, person, history, NOW);
      expect({ current, history, person }).toEqual(before);
      expect(result.restEndsAt).toBeUndefined();
      expect(result.exercises[1]).toEqual(before.current.exercises[1]);
      expect(result.exercises[0].prescription).toMatchObject({ method, methodVersion: 1, rir: 3 });
      const sets = result.exercises[0].sets;
      expect(new Set(sets.map((set) => set.id)).size).toBe(sets.length);
      expect(
        sets.every(
          (set) =>
            set.weight === 0 &&
            set.reps === 0 &&
            set.rir === 3 &&
            !set.completed &&
            !set.technique &&
            !set.pain,
        ),
      ).toBe(true);
    },
  );

  it.each([
    { weight: 5 },
    { reps: 8 },
    { completed: true },
    { technique: true },
    { pain: true },
    { rir: 1 },
  ] satisfies Partial<LoggedSet>[])(
    'protege cualquier registro ingresado al cambiar o restaurar: %j',
    (change) => {
      const current = draft();
      Object.assign(current.exercises[0].sets[0], change);
      const before = structuredClone(current);
      expect(() =>
        applyTrainingMethod('ladder', current, 0, profile(), cleanHistory(), NOW),
      ).toThrow('datos');
      expect(current).toEqual(before);
      const special = applyTrainingMethod('bilbo', draft(), 0, profile(), cleanHistory(), NOW);
      Object.assign(special.exercises[0].sets[0], change);
      expect(
        methodAvailability('standard', special, 0, profile(), cleanHistory(), NOW).allowed,
      ).toBe(false);
    },
  );

  it('exige restaurar antes de cambiar de método y recupera la prescripción original exacta', () => {
    const current = draft();
    const history = cleanHistory();
    const ladder = applyTrainingMethod('ladder', current, 0, profile(), history, NOW);
    expect(() => applyTrainingMethod('bilbo', ladder, 0, profile(), history, NOW)).toThrow(
      'tradicionales',
    );
    const traditional = applyTrainingMethod('standard', ladder, 0, profile(), history, NOW);
    const bilbo = applyTrainingMethod('bilbo', traditional, 0, profile(), history, NOW);
    const restored = applyTrainingMethod('standard', bilbo, 0, profile(), history, NOW);
    expect(bilbo.exercises[0].sets).toHaveLength(3);
    expect(restored.exercises[0].prescription).toEqual({
      ...current.exercises[0].prescription,
      method: 'standard',
      methodVersion: undefined,
    });
    expect(restored.exercises[0].basePrescription).toBeUndefined();
    expect(restored.exercises[0].sets).toHaveLength(3);
    expect(
      restored.exercises[0].sets.every(
        (set) => set.rir === 2 && set.reps === 0 && set.weight === 0,
      ),
    ).toBe(true);
    expect(current.exercises[0].prescription.method).toBeUndefined();
  });

  it.each(METHODS)('bloquea agregar series a %s y vuelve a permitirlo tras restaurar', (method) => {
    const history = cleanHistory();
    const changed = applyTrainingMethod(method, draft(), 0, profile(), history, NOW);
    expect(checkAdditionalSet(changed, 0, profile(), history, NOW)).toMatchObject({
      allowed: false,
      reason: expect.stringContaining('bloque fijo'),
    });
    const restored = applyTrainingMethod('standard', changed, 0, profile(), history, NOW);
    expect(checkAdditionalSet(restored, 0, profile(), history, NOW).allowed).toBe(true);
  });
});

describe('progresión sin mezclar métodos', () => {
  it.each(METHODS)('no traslada cargas convencionales a una prescripción %s', (method) => {
    const prescription = { ...entry().prescription, method, methodVersion: 1 as const };
    expect(recommendProgression('chest-press', prescription, cleanHistory())).toMatchObject({
      action: 'maintain',
    });
    expect(
      recommendProgression('chest-press', prescription, cleanHistory()).suggestedWeight,
    ).toBeUndefined();
  });

  it.each(METHODS)('no traslada la última carga %s a series tradicionales', (method) => {
    const history = cleanHistory();
    history[0].exercises[0].prescription.method = method;
    const result = recommendProgression('chest-press', entry().prescription, history);
    expect(result.action).toBe('maintain');
    expect(result.suggestedWeight).toBeUndefined();
  });

  it('una exposición especial anterior no completa las dos sesiones necesarias para aumentar', () => {
    const history = cleanHistory();
    history[1].exercises[0].prescription.method = 'bilbo';
    expect(recommendProgression('chest-press', entry().prescription, history).action).toBe(
      'maintain',
    );
    expect(recommendProgression('chest-press', entry().prescription, cleanHistory()).action).toBe(
      'increase',
    );
  });

  it('conserva la advertencia de dolor por encima de la recomendación de mantener un método', () => {
    const history = cleanHistory();
    history[0].exercises[0].prescription.method = 'bilbo';
    history[0].exercises[0].sets[0].pain = true;
    expect(recommendProgression('chest-press', entry().prescription, history).action).toBe(
      'reduce',
    );
  });
});
