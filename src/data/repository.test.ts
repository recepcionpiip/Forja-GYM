import { beforeEach, describe, expect, it } from 'vitest';
import { EQUIPMENT, type AppData, type Profile, type Session } from '../domain/types';
import { exercises } from '../domain/exercises';
import { generatePlan } from '../domain/engine';
import {
  deleteData,
  emptyData,
  loadData,
  parseBackup,
  saveData,
  serializeBackup,
  validateData,
} from './repository';

const timestamp = '2026-12-09T12:00:00.000Z';

function methodFixture(method: 'ladder' | 'bilbo'): AppData {
  const data = fixture();
  const entry = data.sessions[0].exercises[0];
  entry.exerciseId = 'chest-press';
  entry.exerciseName = 'Press de pecho en máquina';
  entry.prescription.exerciseId = entry.exerciseId;
  entry.basePrescription = { ...entry.prescription, method: 'standard' };
  entry.prescription = {
    ...entry.prescription,
    method,
    methodVersion: 1,
    sets: method === 'ladder' ? 5 : entry.sets.length,
    rir: 3,
  };
  entry.sets = Array.from({ length: entry.prescription.sets }, (_, index) => ({
    ...entry.sets[0],
    id: `method-${index}`,
    reps: method === 'ladder' ? index + 3 : index === 0 ? 25 : 10,
  }));
  return data;
}

describe('Compatibilidad y persistencia de métodos optativos', () => {
  it.each(['ladder', 'bilbo'] as const)(
    'conserva %s en IndexedDB y respaldo JSON',
    async (method) => {
      const data = methodFixture(method);
      await saveData(data);
      const saved = await loadData();
      expect(saved.sessions[0].exercises[0]).toEqual(data.sessions[0].exercises[0]);
      expect(parseBackup(serializeBackup(saved))).toEqual(saved);
    },
  );
  it('conserva un borrador parcial con método y descanso al recargar', async () => {
    const data = methodFixture('ladder');
    const session = data.sessions.pop()!;
    data.draft = {
      ...session,
      status: 'paused',
      finishedAt: undefined,
      restEndsAt: Date.parse(timestamp) + 15000,
    };
    data.draft.exercises[0].sets[4].completed = false;
    data.draft.exercises[0].sets[4].reps = 0;
    await saveData(data);
    expect((await loadData()).draft).toEqual(data.draft);
  });
  it('admite respaldos anteriores sin método ni versión', () => {
    expect(
      parseBackup(serializeBackup(fixture())).sessions[0].exercises[0].prescription.method,
    ).toBeUndefined();
  });
  it('rechaza métodos desconocidos, versión ausente y base ajena antes de reemplazar', async () => {
    const previous = fixture();
    await saveData(previous);
    const unknown = JSON.parse(serializeBackup(methodFixture('ladder')));
    unknown.sessions[0].exercises[0].prescription.method = 'inventado';
    expect(() => parseBackup(JSON.stringify(unknown))).toThrow();
    const version = methodFixture('bilbo');
    delete version.sessions[0].exercises[0].prescription.methodVersion;
    await expect(saveData(version)).rejects.toThrow();
    const noBase = methodFixture('ladder');
    delete noBase.sessions[0].exercises[0].basePrescription;
    expect(() => validateData(noBase)).toThrow();
    const wrongBase = methodFixture('ladder');
    wrongBase.sessions[0].exercises[0].basePrescription!.exerciseId = 'cable-curl';
    expect(() => validateData(wrongBase)).toThrow();
    expect(await loadData()).toEqual(previous);
  });
  it('rechaza escalera incompleta en estructura y métodos en programa base', () => {
    const data = methodFixture('ladder');
    data.sessions[0].exercises[0].sets.pop();
    expect(() => validateData(data)).toThrow();
    const plan = fixture();
    plan.plans[0].days[0].exercises[0].method = 'bilbo';
    expect(() => validateData(plan)).toThrow();
  });
});

function fixture(): AppData {
  const profile: Profile = {
    id: 'profile-test',
    name: 'Persona de prueba',
    age: 31,
    height: 172,
    initialWeight: 75,
    currentWeight: 74,
    level: 'beginner',
    days: 3,
    minutes: 45,
    goal: 'recomposition',
    equipment: ['bodyweight', 'dumbbells', 'bench'],
    limitations: [],
    limitationNotes: '',
    professionalClearance: false,
    priorities: ['pecho'],
    preferredSplit: 'auto',
    updatedAt: timestamp,
  };
  const exercise = exercises.find((item) => item.unit === 'reps')!;
  const prescription = {
    exerciseId: exercise.id,
    sets: 2,
    repsMin: 8,
    repsMax: 12,
    rir: 3,
    restSeconds: 90,
  };
  const session: Session = {
    id: 'session-1',
    planId: 'plan-1',
    dayId: 'day-1',
    name: 'Sesión de prueba',
    startedAt: timestamp,
    finishedAt: '2026-12-09T12:30:00.000Z',
    status: 'finished',
    exercises: [
      {
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        prescription,
        sets: [
          {
            id: 'set-1',
            weight: 10,
            reps: 10,
            rir: 3,
            completed: true,
            technique: true,
            pain: false,
          },
          {
            id: 'set-2',
            weight: 10,
            reps: 9,
            rir: 3,
            completed: true,
            technique: true,
            pain: false,
          },
        ],
      },
    ],
    elapsedSeconds: 1800,
    difficulty: 6,
    discomfort: '',
    readiness: 'good',
  };
  return {
    schemaVersion: 1,
    profile,
    activePlanId: 'plan-1',
    plans: [
      {
        id: 'plan-1',
        createdAt: timestamp,
        profileSnapshot: profile,
        name: 'Adaptación',
        split: 'Full Body',
        days: [
          {
            id: 'day-1',
            name: 'Full Body A',
            kind: 'strength',
            weekday: 0,
            exercises: [prescription],
            estimatedMinutes: 20,
            note: 'Aprendizaje',
          },
        ],
        warnings: [],
        rationale: ['Disponibilidad'],
        reviewAt: '2027-01-20T12:00:00.000Z',
        deload: false,
      },
    ],
    sessions: [session],
    draft: null,
    measurements: [{ id: 'measurement-1', date: '2026-12-09', weight: 74, waist: 80 }],
    cardio: [
      { id: 'cardio-1', date: '2026-12-09', type: 'walk', minutes: 20, intensity: 'moderate' },
    ],
    updatedAt: timestamp,
  };
}

async function removeDatabase() {
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase('forja-gym');
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('La prueba dejó una conexión abierta.'));
  });
}

beforeEach(removeDatabase);

function walkingFixture(): AppData {
  const data = fixture();
  data.plans[0].walkingVersion = 1;
  data.plans[0].days[0].walk = {
    minutes: 10,
    intensity: 'easy',
    note: 'Caminata suave al terminar.',
  };
  data.cardio.push({
    id: 'linked-walk-1',
    date: '2026-12-09',
    type: 'walk',
    minutes: 7,
    intensity: 'moderate',
    planId: 'plan-1',
    dayId: 'day-1',
  });
  return data;
}

describe('Caminatas planificadas y cardio enlazado', () => {
  it('conserva el objetivo y los minutos reales menores en IndexedDB y JSON', async () => {
    const data = walkingFixture();
    await saveData(data);
    expect(await loadData()).toEqual(data);
    expect(parseBackup(serializeBackup(data))).toEqual(data);
    expect(data.cardio[1].minutes).toBeLessThan(data.plans[0].days[0].walk!.minutes);
  });

  it('conserva un día de recuperación con caminata sin crear sesión de fuerza', async () => {
    const data = walkingFixture();
    const day = {
      id: 'recovery-1',
      name: 'Recuperación',
      kind: 'recovery' as const,
      emphasis: 'recovery' as const,
      weekday: 1,
      exercises: [],
      estimatedMinutes: 15,
      note: 'Recuperación activa.',
      walk: { minutes: 15, intensity: 'easy' as const, note: 'Según tolerancia.' },
    };
    data.plans[0].days.push(day);
    data.cardio.push({ ...data.cardio[1], id: 'recovery-walk', dayId: day.id });
    await saveData(data);
    const saved = await loadData();
    expect(saved.plans[0].days[1]).toEqual(day);
    expect(saved.sessions).toEqual(data.sessions);
    expect(saved.sessions.some((session) => session.dayId === day.id)).toBe(false);
  });

  it('admite versión uno sin caminatas y conserva los respaldos anteriores sin transformarlos', async () => {
    const legacy = fixture();
    await saveData(legacy);
    expect(await loadData()).toEqual(legacy);
    const restored = parseBackup(serializeBackup(legacy));
    expect(restored).toEqual(legacy);
    expect(restored.plans[0]).not.toHaveProperty('walkingVersion');
    expect(restored.plans[0].days[0]).not.toHaveProperty('walk');
    expect(restored.cardio[0]).not.toHaveProperty('planId');
    expect(restored.cardio[0]).not.toHaveProperty('dayId');
    restored.plans[0].walkingVersion = 1;
    await saveData(restored);
    expect(await loadData()).toEqual(restored);
  });

  it.each([5, 20])('admite el límite de %i minutos planificados', (minutes) => {
    const data = walkingFixture();
    data.plans[0].days[0].walk!.minutes = minutes;
    expect(parseBackup(serializeBackup(data))).toEqual(data);
  });

  it.each([1, 300])(
    'admite %i minutos reales sin convertirlos en minutos planificados',
    (minutes) => {
      const data = walkingFixture();
      data.cardio[1].minutes = minutes;
      data.cardio[1].intensity = 'hard';
      const restored = parseBackup(serializeBackup(data));
      expect(restored.cardio[1]).toEqual(data.cardio[1]);
      expect(restored.plans[0].days[0].walk!.minutes).toBe(10);
    },
  );

  it('permite cardio manual repetido y otras modalidades sin vínculos', async () => {
    const data = fixture();
    const modes = ['walk', 'incline', 'bike', 'elliptical', 'moderate', 'intervals'] as const;
    data.cardio.push(
      ...modes.map((type, index) => ({
        ...data.cardio[0],
        id: `manual-${index}`,
        type,
      })),
    );
    await saveData(data);
    expect((await loadData()).cardio).toEqual(data.cardio);
  });

  it('admite la misma fecha en otros días o planes y otras fechas del mismo día', async () => {
    const data = walkingFixture();
    const otherDay = { ...structuredClone(data.plans[0].days[0]), id: 'day-2', weekday: 2 };
    data.plans[0].days.push(otherDay);
    data.plans.push({ ...structuredClone(data.plans[0]), id: 'plan-2' });
    const linked = data.cardio[1];
    data.cardio.push(
      { ...linked, id: 'another-date', date: '2026-12-10' },
      { ...linked, id: 'another-day', dayId: otherDay.id },
      { ...linked, id: 'another-plan', planId: 'plan-2' },
    );
    await saveData(data);
    expect((await loadData()).cardio).toEqual(data.cardio);
  });

  it('persiste una corrección y permite quitar sólo su registro enlazado', async () => {
    const data = walkingFixture();
    data.cardio.push({ ...data.cardio[1], id: 'previous-walk', date: '2026-12-08' });
    await saveData(data);
    const corrected = await loadData();
    corrected.cardio[1].minutes = 9;
    corrected.cardio[1].intensity = 'easy';
    await saveData(corrected);
    expect((await loadData()).cardio).toEqual(corrected.cardio);
    corrected.cardio = corrected.cardio.filter((log) => log.id !== 'linked-walk-1');
    await saveData(corrected);
    expect((await loadData()).cardio).toEqual([data.cardio[0], data.cardio[2]]);
    expect((await loadData()).sessions).toEqual(data.sessions);
  });

  const invalidCases: [string, (data: AppData) => void][] = [
    ['versión desconocida', (data) => Object.assign(data.plans[0], { walkingVersion: 2 })],
    [
      'caminata sin versión',
      (data) => {
        delete data.plans[0].walkingVersion;
      },
    ],
    [
      'minutos planificados negativos',
      (data) => {
        data.plans[0].days[0].walk!.minutes = -1;
      },
    ],
    [
      'menos de cinco minutos planificados',
      (data) => {
        data.plans[0].days[0].walk!.minutes = 4;
      },
    ],
    [
      'más de veinte minutos planificados',
      (data) => {
        data.plans[0].days[0].walk!.minutes = 21;
      },
    ],
    [
      'minutos planificados fraccionarios',
      (data) => {
        data.plans[0].days[0].walk!.minutes = 5.5;
      },
    ],
    [
      'intensidad planificada no suave',
      (data) => Object.assign(data.plans[0].days[0].walk!, { intensity: 'hard' }),
    ],
    [
      'estimación menor que caminata',
      (data) => {
        data.plans[0].days[0].estimatedMinutes = 9;
      },
    ],
    [
      'estimación mayor que disponibilidad',
      (data) => {
        data.plans[0].days[0].estimatedMinutes = 46;
      },
    ],
    [
      'minutos reales nulos',
      (data) => {
        data.cardio[1].minutes = 0;
      },
    ],
    [
      'minutos reales excesivos',
      (data) => {
        data.cardio[1].minutes = 301;
      },
    ],
    [
      'vínculo sólo a plan',
      (data) => {
        delete data.cardio[1].dayId;
      },
    ],
    [
      'vínculo sólo a día',
      (data) => {
        delete data.cardio[1].planId;
      },
    ],
    [
      'modalidad enlazada distinta de caminata',
      (data) => {
        data.cardio[1].type = 'bike';
      },
    ],
    [
      'plan inexistente',
      (data) => {
        data.cardio[1].planId = 'unknown-plan';
      },
    ],
    [
      'día inexistente',
      (data) => {
        data.cardio[1].dayId = 'unknown-day';
      },
    ],
    [
      'día sin caminata',
      (data) => {
        delete data.plans[0].days[0].walk;
      },
    ],
    [
      'registro duplicado con otro identificador',
      (data) => {
        data.cardio.push({ ...data.cardio[1], id: 'duplicate-link' });
      },
    ],
    [
      'día perteneciente a otro plan',
      (data) => {
        const otherPlan = structuredClone(data.plans[0]);
        otherPlan.id = 'plan-2';
        otherPlan.days[0].id = 'other-day';
        data.plans.push(otherPlan);
        data.cardio[1].dayId = 'other-day';
      },
    ],
  ];
  it.each(invalidCases)('rechaza %s sin reemplazar datos existentes', async (_, mutate) => {
    const previous = fixture();
    await saveData(previous);
    const invalid = walkingFixture();
    mutate(invalid);
    expect(() => parseBackup(JSON.stringify(invalid))).toThrow('Datos no válidos');
    await expect(saveData(invalid)).rejects.toThrow('Datos no válidos');
    expect(await loadData()).toEqual(previous);
  });
});

describe('Énfasis y focos musculares compatibles con respaldos anteriores', () => {
  it('todos los planes generados de la matriz admiten respaldo sin perder los focos', () => {
    for (const level of ['beginner', 'intermediate', 'advanced'] as const)
      for (const days of [1, 2, 3, 4, 5, 6, 7])
        for (const minutes of [15, 45, 60])
          for (const equipment of [[...EQUIPMENT], ['bodyweight']] as Profile['equipment'][])
            for (const readiness of ['good', 'tired', 'poor'] as const) {
              const data = emptyData();
              data.profile = { ...fixture().profile!, level, days, minutes, equipment };
              const plan = generatePlan(data.profile, [], readiness);
              data.plans = [plan];
              data.activePlanId = plan.id;
              expect(parseBackup(serializeBackup(data)).plans[0].days).toEqual(plan.days);
            }
  });

  function focusedFixture(): AppData {
    const data = fixture();
    const day = data.plans[0].days[0];
    day.emphasis = 'strong';
    day.focus = [
      {
        name: 'Cuádriceps',
        muscles: ['cuadriceps'],
        targetExercises: 3,
        exerciseIds: [day.exercises[0].exerciseId],
        note: 'Cobertura parcial por tiempo disponible.',
      },
    ];
    return data;
  }

  it('conserva énfasis, cobertura parcial y notas en IndexedDB y JSON', async () => {
    const data = focusedFixture();
    await saveData(data);
    const loaded = await loadData();
    expect(loaded.plans[0].days).toEqual(data.plans[0].days);
    expect(parseBackup(serializeBackup(loaded))).toEqual(loaded);
  });

  it('no inventa énfasis ni focos al abrir un programa anterior', () => {
    const old = parseBackup(serializeBackup(fixture())).plans[0].days[0];
    expect(old.emphasis).toBeUndefined();
    expect(old.focus).toBeUndefined();
  });

  it('rechaza tres variantes redundantes presentadas como foco completo', () => {
    const data = focusedFixture();
    const day = data.plans[0].days[0];
    const ids = ['chest-press', 'dumbbell-bench', 'floor-press'];
    day.exercises = ids.map((exerciseId) => ({ ...day.exercises[0], exerciseId }));
    day.focus = [{ name: 'Pecho', muscles: ['pecho'], targetExercises: 3, exerciseIds: ids }];
    expect(() => validateData(data)).toThrow('complementarias');
    day.focus[0].muscles = ['pecho', 'biceps', 'cuadriceps'];
    expect(() => validateData(data)).toThrow();
  });

  it('rechaza metadatos incoherentes sin reemplazar datos guardados', async () => {
    const previous = fixture();
    await saveData(previous);
    const cases = [
      (day: AppData['plans'][number]['days'][number]) => {
        day.emphasis = 'recovery';
      },
      (day: AppData['plans'][number]['days'][number]) => {
        day.focus![0].exerciseIds = ['cable-curl'];
      },
      (day: AppData['plans'][number]['days'][number]) => {
        day.focus![0].muscles = ['biceps'];
      },
      (day: AppData['plans'][number]['days'][number]) => {
        day.focus![0].exerciseIds.push(day.exercises[0].exerciseId);
      },
      (day: AppData['plans'][number]['days'][number]) => {
        day.focus![0].targetExercises = 4;
      },
    ];
    for (const change of cases) {
      const data = focusedFixture();
      change(data.plans[0].days[0]);
      await expect(saveData(data)).rejects.toThrow();
      expect(await loadData()).toEqual(previous);
    }
    const unknown = JSON.parse(serializeBackup(focusedFixture()));
    unknown.plans[0].days[0].emphasis = 'maximal';
    expect(() => parseBackup(JSON.stringify(unknown))).toThrow();
  });
});

describe('persistencia IndexedDB', () => {
  it('crea un estado vacío válido en una instalación nueva', async () => {
    const data = await loadData();
    expect(validateData(data)).toEqual(data);
    expect(data.profile).toBeNull();
    expect(data.sessions).toEqual([]);
    expect(data.activePlanId).toBeNull();
  });

  it('guarda y recupera perfil, programa, sesiones, medidas y cardio al reabrir la base', async () => {
    const data = fixture();
    await saveData(data);
    expect(await loadData()).toEqual(data);
    data.profile!.name = 'Cambio sólo en memoria';
    expect((await loadData()).profile!.name).toBe('Persona de prueba');
  });

  it('preserva un borrador pausado y los valores reales de sus series', async () => {
    const data = fixture();
    const draft: Session = structuredClone(data.sessions[0]);
    draft.id = 'draft-1';
    draft.status = 'paused';
    delete draft.finishedAt;
    draft.exercises[0].sets[1].completed = false;
    draft.elapsedSeconds = 125;
    data.draft = draft;
    await saveData(data);
    expect((await loadData()).draft).toEqual(draft);
  });

  it('reemplaza el documento completo sin acumular registros eliminados', async () => {
    await saveData(fixture());
    const replacement = emptyData();
    await saveData(replacement);
    expect(await loadData()).toEqual(replacement);
  });

  it('elimina todos los datos personales y permite volver a guardar', async () => {
    await saveData(fixture());
    await deleteData();
    const cleared = await loadData();
    expect(cleared.profile).toBeNull();
    expect(cleared.plans).toEqual([]);
    expect(cleared.sessions).toEqual([]);
    expect(cleared.measurements).toEqual([]);
    expect(cleared.cardio).toEqual([]);
    expect(cleared.draft).toBeNull();
    await saveData(fixture());
    expect((await loadData()).sessions).toHaveLength(1);
  });
});

describe('respaldos', () => {
  it('exporta, importa y persiste un respaldo sin perder campos', async () => {
    const original = fixture();
    const text = serializeBackup(original);
    const imported = parseBackup(text);
    expect(imported).toEqual(original);
    await saveData(imported);
    expect(await loadData()).toEqual(original);
  });

  it.each(['{', '', 'undefined', '{"schemaVersion": 1,}'])('rechaza JSON inválido %j', (json) => {
    expect(() => parseBackup(json)).toThrow('JSON válido');
  });

  it.each(['null', '[]', '42', '"texto"'])('rechaza JSON que no es un respaldo %s', (json) => {
    expect(() => parseBackup(json)).toThrow('Datos no válidos');
  });

  const invalid: [string, (data: AppData) => void][] = [
    [
      'versión desconocida',
      (data) => {
        (data as { schemaVersion: number }).schemaVersion = 2;
      },
    ],
    [
      'carga negativa',
      (data) => {
        data.sessions[0].exercises[0].sets[0].weight = -1;
      },
    ],
    [
      'minutos negativos',
      (data) => {
        data.cardio[0].minutes = -20;
      },
    ],
    [
      'medida negativa',
      (data) => {
        data.measurements[0].waist = -1;
      },
    ],
    [
      'menor de edad',
      (data) => {
        data.profile!.age = 17;
      },
    ],
    [
      'ID vacío',
      (data) => {
        data.sessions[0].id = '';
      },
    ],
    [
      'planes con ID duplicado',
      (data) => {
        data.plans.push(structuredClone(data.plans[0]));
      },
    ],
    [
      'sesiones con ID duplicado',
      (data) => {
        data.sessions.push(structuredClone(data.sessions[0]));
      },
    ],
    [
      'medidas con ID duplicado',
      (data) => {
        data.measurements.push(structuredClone(data.measurements[0]));
      },
    ],
    [
      'días con ID duplicado',
      (data) => {
        data.plans[0].days.push(structuredClone(data.plans[0].days[0]));
      },
    ],
    [
      'series con ID duplicado',
      (data) => {
        data.sessions[0].exercises[0].sets[1].id = 'set-1';
      },
    ],
    [
      'plan activo inexistente',
      (data) => {
        data.activePlanId = 'missing-plan';
      },
    ],
    [
      'sesión sin plan de origen',
      (data) => {
        data.sessions[0].planId = 'missing-plan';
      },
    ],
    [
      'sesión sin día de origen',
      (data) => {
        data.sessions[0].dayId = 'missing-day';
      },
    ],
    [
      'ejercicio desconocido',
      (data) => {
        data.sessions[0].exercises[0].exerciseId = 'missing-exercise';
      },
    ],
    [
      'prescripción de otro ejercicio',
      (data) => {
        data.sessions[0].exercises[0].prescription.exerciseId = exercises.find(
          (e) => e.id !== data.sessions[0].exercises[0].exerciseId,
        )!.id;
      },
    ],
    [
      'serie completada sin repeticiones',
      (data) => {
        data.sessions[0].exercises[0].sets[0].reps = 0;
      },
    ],
    [
      'historial sin finalizar',
      (data) => {
        data.sessions[0].status = 'paused';
      },
    ],
    [
      'sesión finalizada antes de comenzar',
      (data) => {
        data.sessions[0].finishedAt = '2026-12-08T12:00:00.000Z';
      },
    ],
    [
      'fecha corporal inexistente',
      (data) => {
        data.measurements[0].date = '2026-02-31';
      },
    ],
    [
      'rango de repeticiones invertido',
      (data) => {
        data.plans[0].days[0].exercises[0].repsMin = 20;
      },
    ],
  ];

  it.each(invalid)('rechaza %s y conserva el último estado guardado', async (_reason, mutate) => {
    const original = fixture();
    await saveData(original);
    const altered = structuredClone(original);
    mutate(altered);
    await expect(async () => saveData(parseBackup(JSON.stringify(altered)))).rejects.toThrow(
      'Datos no válidos',
    );
    expect(await loadData()).toEqual(original);
  });

  it('rechaza números no finitos incluso antes de serializar', () => {
    const data = fixture();
    data.sessions[0].exercises[0].sets[0].weight = Number.NaN;
    expect(() => serializeBackup(data)).toThrow('Datos no válidos');
  });

  it('rechaza respaldos demasiado grandes antes de analizarlos', () => {
    expect(() => parseBackup(' '.repeat(50_000_001))).toThrow('50 MB');
  });
});
