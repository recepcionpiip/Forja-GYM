import { describe, expect, it } from 'vitest';
import { exercises, getExercise } from './exercises';
import {
  calculatePlanVolume,
  calculateSessionVolume,
  cardioAdvice,
  compatible,
  exerciseMinutes,
  generatePlan,
  getAlternatives,
  getProgramReview,
  recommendProgression,
  VOLUME_CAPS,
} from './engine';
import { EQUIPMENT, GOALS, MUSCLES, type Profile, type Prescription, type Session } from './types';

const profile = (overrides: Partial<Profile> = {}): Profile => ({
  id: 'profile',
  name: 'Alex',
  age: 30,
  height: 170,
  initialWeight: 70,
  currentWeight: 70,
  level: 'beginner',
  days: 3,
  minutes: 50,
  goal: 'muscle',
  equipment: [...EQUIPMENT],
  limitations: [],
  limitationNotes: '',
  professionalClearance: false,
  priorities: [],
  preferredSplit: 'auto',
  updatedAt: '2026-12-09T10:00:00.000Z',
  ...overrides,
});
const prescription: Prescription = {
  exerciseId: 'dumbbell-bench',
  sets: 2,
  repsMin: 8,
  repsMax: 12,
  rir: 2,
  restSeconds: 90,
};
function session(id: string, overrides: Partial<Session> = {}): Session {
  return {
    id,
    planId: 'plan',
    dayId: 'day',
    name: 'Sesión',
    startedAt: `2026-12-0${id}T10:00:00.000Z`,
    finishedAt: `2026-12-0${id}T11:00:00.000Z`,
    status: 'finished',
    elapsedSeconds: 3600,
    difficulty: 7,
    discomfort: '',
    readiness: 'good',
    exercises: [
      {
        exerciseId: prescription.exerciseId,
        exerciseName: 'Press',
        prescription: { ...prescription },
        sets: [1, 2].map((n) => ({
          id: `${id}-${n}`,
          weight: 20,
          reps: 12,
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

describe('Biblioteca original y metadatos', () => {
  it('incluye todos los músculos y metadatos completos sin referencias rotas', () => {
    expect(exercises.length).toBeGreaterThanOrEqual(40);
    expect(new Set(exercises.map((e) => e.id)).size).toBe(exercises.length);
    for (const muscle of MUSCLES)
      expect(exercises.some((e) => e.primary.includes(muscle))).toBe(true);
    for (const e of exercises) {
      expect(e.name.length).toBeGreaterThan(3);
      expect(e.englishName.length).toBeGreaterThan(3);
      expect(e.instructions.length).toBeGreaterThanOrEqual(3);
      expect(e.mistakes.length).toBeGreaterThanOrEqual(1);
      expect(e.safety.length).toBeGreaterThan(10);
      expect(e.primary.length).toBeGreaterThan(0);
      expect(e.primary.some((m) => e.secondary.includes(m))).toBe(false);
      for (const id of e.alternatives) {
        expect(id).not.toBe(e.id);
        expect(getExercise(id).pattern).toBe(e.pattern);
      }
      if (e.media) expect(e.media.license).toBeTruthy();
    }
  });
  it('rechaza un identificador inexistente', () =>
    expect(() => getExercise('inventado')).toThrow('desconocido'));
});

describe('Generación explicable y restricciones', () => {
  it('prioriza adaptación para una persona sin experiencia', () => {
    const plan = generatePlan(profile({ days: 7 }));
    expect(plan.split).toBe('Full Body');
    expect(plan.days).toHaveLength(7);
    const strength = plan.days.filter((d) => d.kind === 'strength');
    expect(strength).toHaveLength(3);
    expect(strength.map((d) => d.weekday)).toEqual([0, 2, 4]);
    expect(
      strength.every(
        (d) => d.exercises.length <= 5 && d.exercises.every((p) => p.sets <= 2 && p.rir === 3),
      ),
    ).toBe(true);
  });
  it('usa híbrida para intermedio cinco días', () => {
    const plan = generatePlan(profile({ level: 'intermediate', days: 5 }));
    expect(plan.split).toBe('PPL + Torso / Piernas');
    expect(plan.days.filter((d) => d.kind === 'strength')).toHaveLength(5);
  });
  it('avanzado siete días conserva un día de recuperación', () => {
    const plan = generatePlan(profile({ level: 'advanced', days: 7 }));
    expect(plan.split).toBe('Push / Pull / Legs');
    expect(plan.days.filter((d) => d.kind === 'strength')).toHaveLength(6);
    expect(plan.days.filter((d) => d.kind === 'recovery')).toHaveLength(1);
  });
  it('soporta división explícita por grupos sólo con nivel y disponibilidad compatibles', () => {
    expect(
      generatePlan(profile({ level: 'advanced', days: 5, preferredSplit: 'body-part' })).split,
    ).toBe('División por grupos');
    const beginner = generatePlan(profile({ preferredSplit: 'body-part' }));
    expect(beginner.split).toBe('Full Body');
    expect(beginner.warnings.some((w) => w.includes('preferida'))).toBe(true);
  });
  it('el equipo limitado nunca introduce equipo no disponible', () => {
    for (const equipment of [
      [],
      ['bodyweight'],
      ['dumbbells'],
      ['bands'],
    ] as Profile['equipment'][]) {
      const plan = generatePlan(profile({ equipment }));
      expect(plan.days.some((d) => d.exercises.length > 0)).toBe(true);
      for (const p of plan.days.flatMap((d) => d.exercises))
        expect(
          getExercise(p.exerciseId).equipment.every(
            (e) => e === 'bodyweight' || equipment.includes(e),
          ),
        ).toBe(true);
    }
    expect(generatePlan(profile({ equipment: [] })).warnings.some((w) => w.includes('tirón'))).toBe(
      true,
    );
  });
  it('no prescribe barra que requiere un rack no confirmado por el perfil', () => {
    const p = profile({ level: 'advanced', equipment: ['barbell', 'bench'], days: 6 });
    const ids = generatePlan(p).days.flatMap((d) => d.exercises.map((e) => e.exerciseId));
    expect(ids).not.toContain('barbell-squat');
    expect(ids).not.toContain('barbell-bench');
    expect(getAlternatives('dumbbell-bench', p).map((e) => e.id)).not.toContain('barbell-bench');
  });
  it('excluye movimientos contraindicados y exige revisión del texto libre', () => {
    const p = profile({ limitations: ['shoulder', 'back'] });
    for (const item of generatePlan(p).days.flatMap((d) => d.exercises))
      expect(
        getExercise(item.exerciseId).contraindications.some((tag) => p.limitations.includes(tag)),
      ).toBe(false);
    expect(() => generatePlan(profile({ limitationNotes: 'Cirugía reciente' }))).toThrow(
      'revisión profesional',
    );
    expect(() =>
      generatePlan(profile({ limitationNotes: 'Evaluado', professionalClearance: true })),
    ).not.toThrow();
  });
  it('bloquea menores y perfiles fuera de rango', () => {
    for (const age of [17, 0, Number.NaN]) expect(() => generatePlan(profile({ age }))).toThrow();
    for (const days of [0, 8, 2.5]) expect(() => generatePlan(profile({ days }))).toThrow();
    for (const minutes of [0, 14, 181, Number.NaN])
      expect(() => generatePlan(profile({ minutes }))).toThrow();
  });
  it('no utiliza sexo ni peso corporal para elegir ejercicios y prescripciones', () => {
    const base = generatePlan(profile({ sex: 'female', currentWeight: 50 }));
    const other = generatePlan(profile({ sex: 'male', currentWeight: 100 }));
    expect(base.days.map((d) => d.exercises)).toEqual(other.days.map((d) => d.exercises));
  });
  it('recomposición conserva entrenamiento de fuerza y no promete composición corporal', () => {
    const p = profile({ goal: 'recomposition', level: 'intermediate', days: 4 });
    expect(generatePlan(p).days.filter((d) => d.kind === 'strength')).toHaveLength(4);
    expect(cardioAdvice(p)).toContain('complementar la fuerza');
  });
  it('aplica presupuesto y topes en todos los niveles, objetivos y disponibilidades', () => {
    for (const level of ['beginner', 'intermediate', 'advanced'] as const)
      for (const days of [1, 2, 3, 4, 5, 6, 7])
        for (const goal of GOALS)
          for (const minutes of [15, 30, 60]) {
            const plan = generatePlan(profile({ level, days, goal, minutes }));
            expect(plan.days).toHaveLength(days);
            expect(new Set(plan.days.map((d) => d.weekday)).size).toBe(days);
            expect(plan.days.every((d) => d.estimatedMinutes <= minutes)).toBe(true);
            for (const volume of Object.values(calculatePlanVolume(plan)))
              expect(volume).toBeLessThanOrEqual(VOLUME_CAPS[level]);
            for (const day of plan.days) {
              expect(new Set(day.exercises.map((e) => e.exerciseId)).size).toBe(
                day.exercises.length,
              );
              expect(
                new Set(day.exercises.map((e) => getExercise(e.exerciseId).pattern)).size,
              ).toBe(day.exercises.length);
            }
          }
  });
  it('readiness baja propone recuperación y tired reduce series sin prescribir kg', () => {
    const poor = generatePlan(profile(), [], 'poor');
    expect(poor.days.every((d) => d.kind === 'recovery' && d.exercises.length === 0)).toBe(true);
    const tired = generatePlan(profile(), [], 'tired');
    expect(tired.deload).toBe(true);
    expect(tired.days.flatMap((d) => d.exercises).every((p) => p.sets === 1 && p.rir === 4)).toBe(
      true,
    );
  });
  it('la fatiga antigua no fuerza una descarga indefinida', () => {
    const history = [
      session('1', { startedAt: '2020-01-01T10:00:00.000Z', difficulty: 9 }),
      session('2', { startedAt: '2020-01-02T10:00:00.000Z', difficulty: 9 }),
    ];
    expect(generatePlan(profile(), history).deload).toBe(false);
  });
  it('prioriza ejercicios productivos y preserva copia del perfil', () => {
    const p = profile();
    const plan = generatePlan(p, [session('1')]);
    expect(
      plan.days.flatMap((d) => d.exercises).some((e) => e.exerciseId === 'dumbbell-bench'),
    ).toBe(true);
    p.name = 'Editado';
    p.equipment.length = 0;
    expect(plan.profileSnapshot.name).toBe('Alex');
    expect(plan.profileSnapshot.equipment.length).toBeGreaterThan(0);
  });
});

describe('Variedad y abdomen integrado', () => {
  const directCore = (plan: ReturnType<typeof generatePlan>) =>
    plan.days.filter((day) =>
      day.exercises.some(
        (p) =>
          getExercise(p.exerciseId).pattern === 'core' &&
          getExercise(p.exerciseId).primary.includes('abdominales'),
      ),
    );

  it('reserva dos días de abdomen directo separados en todos los niveles y disponibilidades; uno si sólo hay un día', () => {
    for (const level of ['beginner', 'intermediate', 'advanced'] as const) {
      for (const days of [1, 2, 3, 4, 5, 6, 7]) {
        const generated = generatePlan(profile({ level, days, minutes: 75 }));
        const coreDays = directCore(generated);
        expect(coreDays, `${level}, ${days} días`).toHaveLength(days === 1 ? 1 : 2);
        if (coreDays.length === 2) {
          const distance = Math.abs(coreDays[0].weekday - coreDays[1].weekday);
          expect(Math.min(distance, 7 - distance)).toBeGreaterThanOrEqual(2);
        }
        for (const day of coreDays) {
          const last = day.exercises.at(-1)!;
          expect(getExercise(last.exerciseId).pattern).toBe('core');
          expect(last.sets).toBe(2);
        }
        for (const value of Object.values(calculatePlanVolume(generated)))
          expect(value).toBeLessThanOrEqual(VOLUME_CAPS[level]);
      }
    }
  });

  it('distribuye dosis en 6–8 ejercicios con equipo completo, nivel intermedio y cuatro días de 75 minutos', () => {
    const generated = generatePlan(profile({ level: 'intermediate', days: 4, minutes: 75 }));
    for (const day of generated.days) {
      expect(day.exercises.length).toBeGreaterThanOrEqual(6);
      expect(day.exercises.length).toBeLessThanOrEqual(8);
      expect(day.estimatedMinutes).toBeLessThanOrEqual(75);
      expect(new Set(day.exercises.map((p) => getExercise(p.exerciseId).pattern)).size).toBe(
        day.exercises.length,
      );
      for (const p of day.exercises.filter((p) =>
        ['curl', 'extension', 'lateral', 'calf', 'core', 'carry'].includes(
          getExercise(p.exerciseId).pattern,
        ),
      )) {
        expect(p.sets).toBeLessThanOrEqual(2);
      }
    }
    expect(generated.days.flatMap((day) => day.exercises).some((p) => p.sets === 3)).toBe(true);
  });

  it('principiantes mantienen pocas series y como máximo seis ejercicios cuando hay tiempo', () => {
    const generated = generatePlan(profile({ minutes: 75 }));
    expect(generated.days.some((day) => day.exercises.length === 6)).toBe(true);
    expect(
      generated.days.every(
        (day) => day.exercises.length <= 6 && day.exercises.every((p) => p.sets <= 2),
      ),
    ).toBe(true);
  });

  it('integra abdomen con equipo limitado sin añadir equipos ni exceder el volumen indirecto', () => {
    for (const level of ['beginner', 'intermediate', 'advanced'] as const) {
      for (const equipment of [
        ['bodyweight'],
        ['bands'],
        ['dumbbells'],
      ] as Profile['equipment'][]) {
        const p = profile({ level, equipment, minutes: 75, days: 5 });
        const generated = generatePlan(p);
        expect(directCore(generated)).toHaveLength(2);
        for (const item of generated.days.flatMap((day) => day.exercises))
          expect(compatible(getExercise(item.exerciseId), p)).toBe(true);
        for (const value of Object.values(calculatePlanVolume(generated)))
          expect(value).toBeLessThanOrEqual(VOLUME_CAPS[level]);
      }
    }
  });

  it('explica falta de cobertura abdominal si las limitaciones excluyen los movimientos', () => {
    const p = profile({
      level: 'intermediate',
      days: 4,
      minutes: 75,
      limitations: ['back', 'shoulder', 'hip', 'wrist', 'knee'],
    });
    const generated = generatePlan(p);
    expect(
      generated.days
        .flatMap((day) => day.exercises)
        .every((item) => compatible(getExercise(item.exerciseId), p)),
    ).toBe(true);
    expect(directCore(generated)).toHaveLength(0);
    expect(generated.warnings.some((message) => message.includes('Abdomen directo: 0'))).toBe(true);
  });

  it('poco tiempo conserva los básicos posibles y explica los recortes sin forzar abdomen', () => {
    const generated = generatePlan(profile({ days: 3, minutes: 15 }));
    expect(generated.days.every((day) => day.estimatedMinutes <= 15)).toBe(true);
    expect(generated.warnings.some((message) => message.includes('Abdomen directo:'))).toBe(true);
    expect(generated.warnings.some((message) => message.includes('se recortaron'))).toBe(true);
    expect(
      generated.days[0].exercises.some((p) => getExercise(p.exerciseId).pattern === 'squat'),
    ).toBe(true);
    expect(generated.days.flatMap((day) => day.exercises).some((p) => p.reduced)).toBe(true);
  });

  it('reserva abdomen con menos series en descarga y no crea fuerza con recuperación pobre', () => {
    const tired = generatePlan(
      profile({ level: 'intermediate', days: 5, minutes: 75 }),
      [],
      'tired',
    );
    expect(directCore(tired)).toHaveLength(2);
    expect(tired.days.flatMap((day) => day.exercises).every((p) => p.sets === 1 && p.reduced)).toBe(
      true,
    );
    expect(directCore(generatePlan(profile({ minutes: 75 }), [], 'poor'))).toHaveLength(0);
  });

  it('el tiempo declarado incluye cada ejercicio final y la entrada en calor', () => {
    const generated = generatePlan(profile({ level: 'advanced', days: 6, minutes: 60 }));
    for (const day of generated.days.filter((day) => day.kind === 'strength')) {
      const seconds =
        300 + day.exercises.reduce((sum, p) => sum + Math.round(exerciseMinutes(p) * 60), 0);
      expect(day.estimatedMinutes).toBe(Math.ceil(seconds / 60));
      expect(day.estimatedMinutes).toBeLessThanOrEqual(60);
      expect(day.exercises.length).toBeLessThanOrEqual(8);
    }
  });
});

describe('Volumen y sustitución', () => {
  it('cuenta sólo series completadas y pondera músculos secundarios una vez', () => {
    const s = session('1');
    s.exercises[0].sets[1].completed = false;
    const volume = calculateSessionVolume([s]);
    expect(volume.pecho).toBe(1);
    expect(volume.triceps).toBe(0.5);
    expect(volume.hombros).toBe(0.5);
    expect(calculateSessionVolume([{ ...s, status: 'paused' }]).pecho).toBe(0);
  });
  it('no cuenta registros imposibles como estímulo', () => {
    const s = session('1');
    s.exercises[0].sets[0].reps = 0;
    s.exercises[0].sets[1].weight = -5;
    expect(calculateSessionVolume([s]).pecho).toBe(0);
  });
  it('alternativas respetan equipo, nivel, restricciones, unidad y contribución muscular', () => {
    const p = profile({ equipment: ['bodyweight', 'dumbbells'], limitations: [] });
    const alternatives = getAlternatives('chest-press', p);
    expect(alternatives.map((e) => e.id)).toContain('floor-press');
    expect(alternatives.map((e) => e.id)).not.toContain('barbell-bench');
    expect(getAlternatives('chest-press', { ...p, limitations: ['shoulder'] })).toHaveLength(0);
    expect(getAlternatives('chest-press', { ...p, limitationNotes: 'Sin evaluar' })).toHaveLength(
      0,
    );
    for (const source of exercises)
      for (const alternative of getAlternatives(source.id, profile({ level: 'advanced' }))) {
        expect(alternative.pattern).toBe(source.pattern);
        expect(alternative.unit).toBe(source.unit);
        expect(alternative.primary.every((m) => source.primary.includes(m))).toBe(true);
        expect(alternative.secondary.every((m) => source.secondary.includes(m))).toBe(true);
      }
  });
});

describe('Doble progresión y revisión', () => {
  it('no inventa cargas iniciales ni progresa con una sola exposición', () => {
    expect(recommendProgression('dumbbell-bench', prescription, []).action).toBe('learn');
    expect(
      recommendProgression('dumbbell-bench', prescription, []).suggestedWeight,
    ).toBeUndefined();
    expect(recommendProgression('dumbbell-bench', prescription, [session('1')]).action).toBe(
      'maintain',
    );
  });
  it('sugiere un incremento pequeño tras dos exposiciones completas equivalentes', () => {
    const result = recommendProgression('dumbbell-bench', prescription, [
      session('1'),
      session('2'),
    ]);
    expect(result.action).toBe('increase');
    expect(result.suggestedWeight).toBe(20.5);
  });
  it('no omite la última exposición incompleta para usar otras favorables', () => {
    const latest = session('3');
    latest.exercises[0].sets[1].completed = false;
    expect(
      recommendProgression('dumbbell-bench', prescription, [session('1'), session('2'), latest])
        .action,
    ).toBe('maintain');
  });
  it('sesión parcial en otro ejercicio tampoco habilita el aumento', () => {
    const latest = session('2');
    latest.exercises.push({
      ...latest.exercises[0],
      exerciseId: 'dumbbell-curl',
      sets: latest.exercises[0].sets.map((set) => ({ ...set, completed: false })),
    });
    expect(
      recommendProgression('dumbbell-bench', prescription, [session('1'), latest]).action,
    ).toBe('maintain');
  });
  it('bloquea aumentos con dolor, mala técnica, RIR insuficiente o cargas no comparables', () => {
    for (const mutation of [
      (s: Session) => {
        s.exercises[0].sets[0].pain = true;
      },
      (s: Session) => {
        s.exercises[0].sets[0].technique = false;
      },
      (s: Session) => {
        s.exercises[0].sets[0].rir = 1;
      },
      (s: Session) => {
        s.exercises[0].sets[0].weight = 21;
      },
      (s: Session) => {
        s.discomfort = 'Molestia';
      },
      (s: Session) => {
        s.exercises[0].prescription.repsMax = 15;
      },
    ]) {
      const latest = session('2');
      mutation(latest);
      expect(
        recommendProgression('dumbbell-bench', prescription, [session('1'), latest]).action,
      ).not.toBe('increase');
    }
  });
  it('no impone un mínimo de kg desproporcionado para cargas pequeñas', () => {
    const history = [session('1'), session('2')];
    history.forEach((s) => s.exercises[0].sets.forEach((set) => (set.weight = 2)));
    expect(recommendProgression('dumbbell-bench', prescription, history).suggestedWeight).toBe(
      2.05,
    );
    history.forEach((s) => s.exercises[0].sets.forEach((set) => (set.weight = 0)));
    expect(recommendProgression('dumbbell-bench', prescription, history).action).toBe('maintain');
  });
  it('señala estancamiento sin agregar volumen a ciegas', () => {
    const history = [session('1'), session('2'), session('3')];
    history.forEach((s) => s.exercises[0].sets.forEach((set) => (set.reps = 10)));
    expect(recommendProgression('dumbbell-bench', prescription, history).reason).toContain(
      'Tres exposiciones',
    );
  });
  it('el objetivo secundario adapta cardio sin sumar volumen de fuerza', () => {
    const primary = profile({ goal: 'health' });
    const secondary = profile({ goal: 'health', secondaryGoal: 'recomposition' });
    expect(cardioAdvice(secondary)).toContain('2–3');
    expect(generatePlan(secondary).days.map((d) => d.exercises)).toEqual(
      generatePlan(primary).days.map((d) => d.exercises),
    );
  });
  it('la revisión recuerda conservar ejercicios útiles y detecta cumplimiento bajo', () => {
    const plan = generatePlan(profile());
    plan.createdAt = '2020-01-01T00:00:00.000Z';
    plan.reviewAt = '2020-02-12T00:00:00.000Z';
    const review = getProgramReview(plan, []);
    expect(review.some((n) => n.includes('Conservá'))).toBe(true);
    expect(review.some((n) => n.includes('menos sesiones'))).toBe(true);
  });
});
