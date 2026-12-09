import { exercises, getExercise } from './exercises';
import { describeFocus, focusFamily, type FocusKey } from './focus';
import { allocateWalk } from './walking';
import {
  MUSCLES,
  MUSCLE_LABELS,
  type Exercise,
  type Level,
  type Muscle,
  type Pattern,
  type Plan,
  type PlanDay,
  type Prescription,
  type Profile,
  type Progression,
  type Session,
  type SessionExercise,
  type Volume,
} from './types';

export const VOLUME_CAPS: Record<Level, number> = { beginner: 10, intermediate: 16, advanced: 20 };
const levelRank: Record<Level, number> = { beginner: 0, intermediate: 1, advanced: 2 };
const emptyVolume = (): Volume => Object.fromEntries(MUSCLES.map((m) => [m, 0])) as Volume;
const unique = (values: string[]) => [...new Set(values)];
function addVolume(volume: Volume, exercise: Exercise, sets: number): void {
  exercise.primary.forEach((m) => (volume[m] += sets));
  exercise.secondary
    .filter((m) => !exercise.primary.includes(m))
    .forEach((m) => (volume[m] += sets * 0.5));
}
export function calculatePlanVolume(plan: Plan): Volume {
  const volume = emptyVolume();
  plan.days.forEach((day) =>
    day.exercises.forEach((p) => addVolume(volume, getExercise(p.exerciseId), p.sets)),
  );
  return volume;
}
export function calculatePlanVolumeBreakdown(
  plan: Plan,
): Record<Muscle, { direct: number; indirect: number; total: number }> {
  const result = Object.fromEntries(
    MUSCLES.map((m) => [m, { direct: 0, indirect: 0, total: 0 }]),
  ) as Record<Muscle, { direct: number; indirect: number; total: number }>;
  for (const day of plan.days)
    for (const p of day.exercises) {
      const item = getExercise(p.exerciseId);
      for (const muscle of item.primary) result[muscle].direct += p.sets;
      for (const muscle of item.secondary.filter((m) => !item.primary.includes(m)))
        result[muscle].indirect += p.sets * 0.5;
    }
  for (const muscle of MUSCLES)
    result[muscle].total = result[muscle].direct + result[muscle].indirect;
  return result;
}
export function calculateSessionVolume(sessions: Session[]): Volume {
  const volume = emptyVolume();
  sessions
    .filter((s) => s.status === 'finished')
    .forEach((s) =>
      s.exercises.forEach((item) => {
        const count = item.sets.filter(
          (set) =>
            set.completed &&
            set.reps > 0 &&
            Number.isFinite(set.reps) &&
            set.weight >= 0 &&
            Number.isFinite(set.weight),
        ).length;
        addVolume(volume, getExercise(item.exerciseId), count);
      }),
    );
  return volume;
}
export function compatible(item: Exercise, profile: Profile): boolean {
  // The current equipment contract cannot attest rack/safeties. Keep these in the library only.
  return (
    !['barbell-squat', 'barbell-bench'].includes(item.id) &&
    item.equipment.every((eq) => eq === 'bodyweight' || profile.equipment.includes(eq)) &&
    levelRank[item.difficulty] <= levelRank[profile.level] &&
    !item.contraindications.some((tag) => profile.limitations.includes(tag))
  );
}
export function getAlternatives(exerciseId: string, profile: Profile): Exercise[] {
  const source = getExercise(exerciseId);
  if (profile.limitationNotes.trim() && !profile.professionalClearance) return [];
  return source.alternatives
    .map(getExercise)
    .filter(
      (item) =>
        compatible(item, profile) &&
        item.unit === source.unit &&
        source.primary.every((m) => item.primary.includes(m)) &&
        item.primary.every((m) => source.primary.includes(m)) &&
        item.secondary.every((m) => source.secondary.includes(m)),
    );
}

type Split = 'full-body' | 'upper-lower' | 'ppl' | 'hybrid' | 'body-part';
const splitNames: Record<Split, string> = {
  'full-body': 'Full Body',
  'upper-lower': 'Torso / Piernas',
  ppl: 'Push / Pull / Legs',
  hybrid: 'PPL + Torso / Piernas',
  'body-part': 'División por grupos',
};
const upper: Pattern[] = [
  'horizontal-push',
  'horizontal-pull',
  'vertical-push',
  'vertical-pull',
  'lateral',
  'curl',
  'extension',
  'carry',
];
const lower: Pattern[] = ['squat', 'hinge', 'knee-flexion', 'hip-extension', 'calf', 'carry'];
const push: Pattern[] = [
  'horizontal-push',
  'vertical-push',
  'lateral',
  'extension',
  'calf',
  'carry',
];
const pull: Pattern[] = ['vertical-pull', 'horizontal-pull', 'rear-delt', 'curl', 'shrug', 'wrist'];
const MAIN_PATTERNS = new Set<Pattern>([
  'squat',
  'hinge',
  'horizontal-push',
  'vertical-push',
  'horizontal-pull',
  'vertical-pull',
]);
function templates(
  split: Split,
  index: number,
  level: Level,
): { name: string; patterns: Pattern[] } {
  if (split === 'full-body')
    return {
      name: `Cuerpo completo ${String.fromCharCode(65 + (index % 2))}`,
      patterns:
        index % 2 === 0
          ? [
              'squat',
              'horizontal-push',
              'horizontal-pull',
              'hinge',
              'calf',
              ...(level === 'beginner' ? [] : (['lateral', 'curl', 'extension'] as Pattern[])),
            ]
          : [
              'squat',
              'horizontal-push',
              'vertical-pull',
              'knee-flexion',
              'hip-extension',
              'calf',
              ...(level === 'beginner' ? [] : (['curl', 'rear-delt'] as Pattern[])),
            ],
    };
  if (split === 'upper-lower')
    return {
      name: index % 2 === 0 ? 'Torso' : 'Piernas',
      patterns: index % 2 === 0 ? upper : lower,
    };
  if (split === 'ppl' || split === 'hybrid') {
    if (split === 'hybrid' && index === 3) return { name: 'Torso', patterns: upper };
    if (split === 'hybrid' && index === 4) return { name: 'Piernas B', patterns: lower };
    return [
      { name: 'Empuje', patterns: push },
      { name: 'Tirón', patterns: pull },
      { name: 'Piernas', patterns: lower },
    ][index % 3];
  }
  return [
    {
      name: 'Pecho y tríceps',
      patterns: ['horizontal-push', 'extension', 'lateral', 'calf', 'carry'] as Pattern[],
    },
    {
      name: 'Espalda',
      patterns: pull,
    },
    { name: 'Piernas', patterns: lower },
    {
      name: 'Hombros y brazos',
      patterns: [
        'vertical-push',
        'lateral',
        'curl',
        'extension',
        'wrist',
        'rear-delt',
      ] as Pattern[],
    },
    {
      name: 'Cadena posterior y abdomen',
      patterns: ['hinge', 'hip-extension', 'knee-flexion', 'calf', 'carry'] as Pattern[],
    },
  ][index % 5];
}
function chooseSplit(profile: Profile, warnings: string[]): { split: Split; count: number } {
  const automatic: Split =
    profile.level === 'beginner' || profile.days <= 3
      ? 'full-body'
      : profile.days === 4
        ? 'upper-lower'
        : profile.days >= 6
          ? 'ppl'
          : 'hybrid';
  let split: Split = automatic;
  if (profile.preferredSplit !== 'auto') {
    const requested = profile.preferredSplit;
    const valid =
      profile.level === 'beginner'
        ? requested === 'full-body'
        : requested === 'full-body' ||
          (requested === 'upper-lower' && profile.days >= 4) ||
          (requested === 'ppl' && profile.days >= 3) ||
          (requested === 'hybrid' && profile.days >= 5) ||
          (requested === 'body-part' && profile.level === 'advanced' && profile.days >= 5);
    if (valid) split = requested;
    else
      warnings.push(
        'La división preferida no encaja con el nivel o los días disponibles; se eligió una estructura más simple.',
      );
  }
  const count =
    split === 'full-body'
      ? Math.min(3, profile.days)
      : split === 'upper-lower'
        ? 4
        : split === 'ppl'
          ? profile.days >= 6
            ? 6
            : 3
          : 5;
  return { split, count };
}
function blueprint(split: Split, index: number, profile: Profile, deload: boolean) {
  const template = templates(split, index, profile.level);
  if (profile.level === 'beginner')
    return {
      ...template,
      base: template.patterns.filter((p) => MAIN_PATTERNS.has(p)),
      emphasis: (deload ? 'light' : 'adaptation') as NonNullable<PlanDay['emphasis']>,
      blocks: [] as { key: FocusKey; target: number }[],
    };
  let emphasis: NonNullable<PlanDay['emphasis']> = 'strong';
  let keys: FocusKey[];
  let base: Pattern[];
  if (split === 'full-body') {
    emphasis = index % 2 === 0 ? 'strong' : 'light';
    keys = [
      profile.priorities[Math.floor(index / 2) % Math.max(1, profile.priorities.length)] ??
        (index === 2 ? 'back' : 'pecho'),
    ];
    base = template.patterns.filter((p) => MAIN_PATTERNS.has(p));
  } else if (split === 'upper-lower') {
    emphasis = index < 2 ? 'strong' : 'light';
    keys = index % 2 === 0 ? ['pecho', 'back'] : ['cuadriceps', 'femorales'];
    base =
      index % 2 === 0
        ? index < 2
          ? ['horizontal-push', 'horizontal-pull']
          : ['horizontal-push', 'horizontal-pull', 'vertical-pull', 'vertical-push']
        : ['squat', 'hinge'];
  } else if (split === 'body-part') {
    emphasis = index === 4 ? 'light' : 'strong';
    keys = [
      ['pecho', 'triceps'],
      ['back', 'biceps'],
      ['cuadriceps', 'femorales'],
      ['hombros'],
      ['gluteos', 'femorales'],
    ][index] as FocusKey[];
    base = [
      ['horizontal-push', 'extension'],
      ['vertical-pull', 'horizontal-pull', 'curl'],
      ['squat', 'hinge'],
      ['vertical-push', 'curl', 'extension'],
      ['hinge', 'hip-extension'],
    ][index] as Pattern[];
  } else {
    emphasis = index < 3 ? 'strong' : 'light';
    if (split === 'hybrid' && index === 3) {
      keys = ['pecho', 'back'];
      base = ['horizontal-push', 'horizontal-pull', 'vertical-pull', 'vertical-push'];
    } else if ((split === 'hybrid' && index === 4) || index % 3 === 2) {
      keys = ['cuadriceps', 'femorales'];
      base = ['squat', 'hinge'];
    } else if (index % 3 === 0) {
      keys = ['pecho', 'triceps'];
      base = ['horizontal-push', 'extension'];
    } else {
      keys = ['back', 'biceps'];
      base = ['vertical-pull', 'horizontal-pull', 'curl'];
    }
  }
  if (deload) emphasis = 'light';
  const blocks = keys.map((key) => ({
    key,
    target: emphasis === 'strong' ? 3 : key === 'back' || key === 'gluteos' ? 2 : 1,
  }));
  return { ...template, base, emphasis, blocks };
}
function strengthWeekdays(count: number): number[] {
  return count === 1
    ? [0]
    : count === 2
      ? [0, 3]
      : count === 3
        ? [0, 2, 4]
        : count === 4
          ? [0, 1, 3, 4]
          : count === 5
            ? [0, 1, 2, 4, 5]
            : [0, 1, 2, 3, 4, 5];
}
function prescription(item: Exercise, profile: Profile, deload: boolean): Prescription {
  const strength =
    profile.goal === 'strength' &&
    profile.level !== 'beginner' &&
    MAIN_PATTERNS.has(item.pattern) &&
    ![
      'core',
      'calf',
      'curl',
      'extension',
      'lateral',
      'rear-delt',
      'shrug',
      'wrist',
      'carry',
    ].includes(item.pattern);
  const endurance = profile.goal === 'endurance';
  return {
    exerciseId: item.id,
    sets: deload ? 1 : profile.level === 'beginner' || !MAIN_PATTERNS.has(item.pattern) ? 2 : 3,
    repsMin: item.unit === 'seconds' ? 20 : strength ? 5 : endurance ? 12 : 8,
    repsMax: item.unit === 'seconds' ? 40 : strength ? 8 : endurance ? 18 : 12,
    rir: deload ? 4 : profile.level === 'beginner' ? 3 : 2,
    restSeconds: strength ? 150 : item.pattern === 'core' || item.pattern === 'calf' ? 60 : 90,
    ...(deload ? { reduced: true } : {}),
  };
}
export function exerciseMinutes(p: Prescription): number {
  const item = getExercise(p.exerciseId);
  const workingSeconds = item.unit === 'seconds' ? p.repsMax : Math.max(40, p.repsMax * 3);
  // Includes rest after each set, setup and transitions; bilateral exercises are deliberately conservative.
  const unilateral = [
    'split-squat',
    'dumbbell-row',
    'cable-core',
    'cable-lateral',
    'band-triceps',
    'wrist-curl',
    'reverse-wrist',
  ].includes(item.id)
    ? 2
    : 1;
  return 1 + (p.sets * (workingSeconds * unilateral + p.restSeconds)) / 60;
}
function validateProfile(profile: Profile): void {
  if (!Number.isFinite(profile.age) || profile.age < 18 || profile.age > 110)
    throw new Error(
      'Las rutinas automatizadas están disponibles sólo para adultos de 18 a 110 años.',
    );
  if (!Number.isInteger(profile.days) || profile.days < 1 || profile.days > 7)
    throw new Error('Elegí entre 1 y 7 días disponibles.');
  if (!Number.isFinite(profile.minutes) || profile.minutes < 15 || profile.minutes > 120)
    throw new Error('La duración debe estar entre 15 y 120 minutos.');
  if (profile.limitationNotes.trim() && !profile.professionalClearance)
    throw new Error(
      'Las limitaciones indicadas en texto requieren revisión profesional antes de generar una rutina.',
    );
  if (!(profile.level in levelRank)) throw new Error('Nivel de experiencia inválido.');
}
export function generatePlan(
  profile: Profile,
  sessions: Session[] = [],
  readiness: 'good' | 'tired' | 'poor' = 'good',
): Plan {
  validateProfile(profile);
  const now = new Date();
  const warnings: string[] = [];
  const recent = sessions
    .filter(
      (s) =>
        s.status === 'finished' &&
        now.getTime() - Date.parse(s.startedAt) >= 0 &&
        now.getTime() - Date.parse(s.startedAt) < 14 * 24 * 60 * 60 * 1000,
    )
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .slice(0, 2);
  const recentFatigue =
    recent.length === 2 &&
    recent.every((s) => s.difficulty >= 9 || s.readiness === 'poor' || !!s.discomfort.trim());
  const deload = readiness === 'tired' || recentFatigue;
  const { split, count } = chooseSplit(profile, warnings);
  const schedule = strengthWeekdays(count);
  const volume = emptyVolume();
  const cap = VOLUME_CAPS[profile.level];
  const productiveIds = new Set(
    sessions
      .filter((s) => s.status === 'finished')
      .flatMap((s) =>
        s.exercises
          .filter((e) => e.sets.some((set) => set.completed && set.technique && !set.pain))
          .map((e) => e.exerciseId),
      ),
  );
  const available = exercises.filter((e) => compatible(e, profile));
  const days: PlanDay[] = [];
  if (profile.limitations.length)
    warnings.push(
      'Se excluyeron ejercicios con etiquetas de limitación compatibles. Este filtro conservador no evalúa lesiones ni prescribe rehabilitación.',
    );
  if (readiness === 'poor')
    warnings.push(
      'Con recuperación muy baja se propone sólo actividad suave. Ante dolor, lesión, mareo o malestar, detené el entrenamiento y consultá a un profesional.',
    );
  if (deload)
    warnings.push(
      'Se propone una semana de menor volumen y más repeticiones en reserva por señales de fatiga. Revisá la propuesta: no se cambiaron cargas.',
    );
  const maximumExercises = profile.level === 'beginner' ? (profile.minutes >= 60 ? 6 : 5) : 8;
  const drafts = Array.from({ length: count }, (_, index) => ({
    template: blueprint(split, index, profile, deload),
    minutes: 5,
    chosen: [] as Prescription[],
    patterns: new Set<Pattern>(),
    clipped: false,
  }));
  type Draft = (typeof drafts)[number];
  const maximumFor = (draft: Draft) =>
    Math.min(
      maximumExercises,
      deload ? 5 : draft.template.emphasis === 'light' ? 6 : maximumExercises,
    );
  const candidateScore = (item: Exercise) =>
    Number(productiveIds.has(item.id)) * 20 +
    item.primary.filter((muscle) => profile.priorities.includes(muscle)).length * 5 +
    Number(item.equipment.includes('machine')) * 3 +
    Number(item.equipment.includes('cable')) * 2 +
    levelRank[item.difficulty] * 0.2 -
    Number(item.id === 'body-hinge');
  const candidatesFor = (pattern: Pattern) =>
    available
      .filter(
        (item) =>
          item.pattern === pattern && (pattern !== 'core' || item.primary.includes('abdominales')),
      )
      .sort((a, b) => candidateScore(b) - candidateScore(a));
  const familyIds = (draft: Draft, key: FocusKey) =>
    draft.chosen.map((p) => p.exerciseId).filter((id) => focusFamily(id, key) !== undefined);
  const canUse = (draft: Draft, item: Exercise): boolean => {
    if (draft.chosen.some((p) => p.exerciseId === item.id)) return false;
    for (const block of draft.template.blocks) {
      const definition = describeFocus(block.key);
      const family = focusFamily(item.id, block.key);
      // A generic curl/press cannot count as an extra independent focus variant.
      if (item.primary.some((m) => definition.muscles.includes(m)) && family === undefined)
        return false;
      if (!family) continue;
      const existing = familyIds(draft, block.key);
      if (
        existing.length >= block.target ||
        existing.some((id) => focusFamily(id, block.key) === family)
      )
        return false;
    }
    if (!draft.patterns.has(item.pattern)) return true;
    // Repeating a pattern is permitted only inside a complementary, explicitly named focus.
    const samePattern = draft.chosen.filter(
      (p) => getExercise(p.exerciseId).pattern === item.pattern,
    );
    return draft.template.blocks.some((block) => {
      const family = focusFamily(item.id, block.key);
      return (
        family !== undefined &&
        samePattern.every((p) => {
          const other = focusFamily(p.exerciseId, block.key);
          return other !== undefined && other !== family;
        })
      );
    });
  };
  const dose = (draft: Draft, item: Exercise): Prescription => {
    const p = prescription(item, profile, deload);
    if (deload) return p;
    if (draft.template.emphasis === 'light')
      return {
        ...p,
        sets: MAIN_PATTERNS.has(item.pattern) ? 2 : 1,
        rir: Math.max(p.rir, 3),
        reduced: true,
      };
    if (profile.level !== 'beginner')
      p.sets = profile.level === 'advanced' && MAIN_PATTERNS.has(item.pattern) ? 3 : 2;
    return p;
  };
  const fitItem = (
    draft: Draft,
    item: Exercise,
    budget: Volume,
    exactSets?: number,
  ): Prescription | undefined => {
    if (draft.chosen.length >= maximumFor(draft) || !canUse(draft, item)) return;
    const p = dose(draft, item);
    if (exactSets !== undefined) p.sets = exactSets;
    const plannedSets = p.sets;
    while (p.sets > 0) {
      const projected = { ...budget };
      addVolume(projected, item, p.sets);
      if (
        MUSCLES.every((m) => projected[m] <= cap) &&
        draft.minutes + exerciseMinutes(p) <= profile.minutes + 1e-9
      ) {
        if (p.sets < plannedSets) p.reduced = true;
        return p;
      }
      if (exactSets !== undefined) break;
      p.sets -= 1;
    }
  };
  const fit = (draft: Draft, pattern: Pattern, budget: Volume, exactSets?: number) => {
    for (const item of candidatesFor(pattern)) {
      const p = fitItem(draft, item, budget, exactSets);
      if (p) return p;
    }
  };
  const assign = (draft: Draft, p: Prescription) => {
    draft.chosen.push(p);
    draft.patterns.add(getExercise(p.exerciseId).pattern);
    draft.minutes += exerciseMinutes(p);
    addVolume(volume, getExercise(p.exerciseId), p.sets);
  };
  const addPattern = (draft: Draft, pattern: Pattern) => {
    if (draft.patterns.has(pattern)) return;
    const selected = fit(draft, pattern, volume);
    if (selected) {
      if (selected.sets < dose(draft, getExercise(selected.exerciseId)).sets) draft.clipped = true;
      assign(draft, selected);
    } else if (!candidatesFor(pattern).length) {
      warnings.push(
        'Sin alternativa compatible para el patrón ' +
          patternLabels[pattern] +
          '. No se reemplazó por un ejercicio de otro patrón.',
      );
    } else draft.clipped = true;
  };

  let coreExposureCount = 0;
  let prioritySets = 0;
  if (readiness !== 'poor') {
    // Reserve balanced foundations for every day before filling any day's accessory list.
    for (const draft of drafts)
      draft.template.base.forEach((pattern) => addPattern(draft, pattern));

    const preferred = (index: number) =>
      Number(/Piernas|Cadena posterior/.test(drafts[index].template.name));
    const gap = (a: number, b: number) =>
      Math.min(Math.abs(schedule[a] - schedule[b]), 7 - Math.abs(schedule[a] - schedule[b]));
    const pairs: number[][] = [];
    for (let a = 0; a < count; a++)
      for (let b = a + 1; b < count; b++) if (gap(a, b) >= 2) pairs.push([a, b]);
    pairs.sort(
      (a, b) =>
        preferred(b[0]) + preferred(b[1]) - preferred(a[0]) - preferred(a[1]) ||
        gap(b[0], b[1]) - gap(a[0], a[1]),
    );
    const singles = drafts
      .map((_, index) => index)
      .sort((a, b) => preferred(b) - preferred(a))
      .map((index) => [index]);
    for (const group of [...pairs, ...singles]) {
      const projected = { ...volume };
      const reservations: { index: number; p: Prescription }[] = [];
      for (const index of group) {
        const p = fit(drafts[index], 'core', projected, deload ? 1 : 2);
        if (!p) break;
        addVolume(projected, getExercise(p.exerciseId), p.sets);
        reservations.push({ index, p });
      }
      if (reservations.length !== group.length) continue;
      reservations.forEach(({ index, p }) => assign(drafts[index], p));
      coreExposureCount = reservations.length;
      break;
    }
    const targetCoreExposures = Math.min(count, 2);
    if (coreExposureCount < targetCoreExposures)
      warnings.push(
        'Abdomen directo: ' +
          coreExposureCount +
          ' de ' +
          targetCoreExposures +
          ' días previstos. El equipo, las limitaciones o el presupuesto de tiempo/volumen no permiten completar la reserva sin desplazar básicos.',
      );

    // Coverage is global: e.g. back/arm work is reserved before carries consume forearm capacity.
    for (const muscle of [...new Set([...profile.priorities, ...MUSCLES])]) {
      if (volume[muscle] > 0) continue;
      const placements = drafts
        .flatMap((draft, index) =>
          available
            .filter((item) => item.primary.includes(muscle) || item.secondary.includes(muscle))
            .map((item) => ({
              draft,
              item,
              index,
              score:
                Number(
                  draft.template.blocks.some((b) => focusFamily(item.id, b.key) !== undefined),
                ) *
                  100 +
                Number(item.primary.includes(muscle)) * 20 +
                Number(
                  ['cuadriceps', 'femorales', 'gluteos', 'gemelos'].includes(muscle) &&
                    /Piernas|Cadena posterior/.test(draft.template.name),
                ) *
                  30 +
                Number(draft.template.patterns.includes(item.pattern)) * 10 +
                candidateScore(item) -
                draft.minutes / 100,
            })),
        )
        .sort((a, b) => b.score - a.score || a.index - b.index);
      for (const placement of placements) {
        const p = fitItem(placement.draft, placement.item, volume);
        if (!p) continue;
        assign(placement.draft, p);
        break;
      }
    }

    // A preference changes real dose, not only labels. Reserve at most two additional sets,
    // spread over priority movements, before optional focus variants and carry/wrist work.
    if (profile.priorities.length && !deload && profile.level !== 'beginner') {
      const additions = new Map<Prescription, number>();
      for (let extra = 0; extra < 2; extra++) {
        const candidates = drafts
          .flatMap((draft, dayIndex) =>
            draft.chosen.map((p) => ({
              draft,
              p,
              dayIndex,
              item: getExercise(p.exerciseId),
            })),
          )
          .filter(
            (x) =>
              x.draft.template.emphasis === 'strong' &&
              !x.p.reduced &&
              x.item.primary.some((m) => profile.priorities.includes(m)) &&
              x.p.sets < 4,
          )
          .sort(
            (a, b) =>
              (additions.get(a.p) ?? 0) - (additions.get(b.p) ?? 0) ||
              Number(b.draft.template.emphasis === 'strong') -
                Number(a.draft.template.emphasis === 'strong') ||
              Math.min(
                ...a.item.primary.map((m) => {
                  const i = profile.priorities.indexOf(m);
                  return i < 0 ? 99 : i;
                }),
              ) -
                Math.min(
                  ...b.item.primary.map((m) => {
                    const i = profile.priorities.indexOf(m);
                    return i < 0 ? 99 : i;
                  }),
                ) ||
              a.dayIndex - b.dayIndex,
          );
        let added = false;
        for (const candidate of candidates) {
          const projected = { ...volume };
          addVolume(projected, candidate.item, 1);
          const more = { ...candidate.p, sets: candidate.p.sets + 1 };
          const minutes = exerciseMinutes(more) - exerciseMinutes(candidate.p);
          if (
            MUSCLES.some((m) => projected[m] > cap) ||
            candidate.draft.minutes + minutes > profile.minutes + 1e-9
          )
            continue;
          candidate.p.sets += 1;
          candidate.draft.minutes += minutes;
          addVolume(volume, candidate.item, 1);
          additions.set(candidate.p, (additions.get(candidate.p) ?? 0) + 1);
          prioritySets++;
          added = true;
          break;
        }
        if (!added) break;
      }
      if (prioritySets < 2)
        warnings.push(
          'Prioridades musculares: se reservaron ' +
            prioritySets +
            ' de 2 series adicionales posibles. El presupuesto de tiempo o volumen impide agregar más sin desplazar la base equilibrada.',
        );
    }

    // Three complementary families for protagonists on strong days; fewer on light days.
    // Different equipment alone never creates another family.
    for (let round = 0; round < 3; round++)
      for (const draft of drafts)
        for (const block of draft.template.blocks) {
          if (familyIds(draft, block.key).length >= block.target) continue;
          const definition = describeFocus(block.key);
          for (const family of definition.families) {
            if (
              familyIds(draft, block.key).some((id) => focusFamily(id, block.key) === family.name)
            )
              continue;
            const candidates = family.ids
              .map((id) => available.find((item) => item.id === id))
              .filter((item): item is Exercise => !!item)
              .sort((a, b) => candidateScore(b) - candidateScore(a));
            let selected: Prescription | undefined;
            for (const item of candidates) {
              selected = fitItem(draft, item, volume);
              if (selected) break;
            }
            if (selected) {
              assign(draft, selected);
              break;
            }
          }
        }

    // Fill useful support patterns only after weekly coverage, priorities and focus allocation.
    for (const late of [false, true])
      for (const draft of drafts) {
        const patterns = draft.template.patterns.filter(
          (pattern) =>
            pattern !== 'core' &&
            !draft.template.base.includes(pattern) &&
            (pattern === 'carry' || pattern === 'wrist') === late,
        );
        patterns.forEach((pattern) => addPattern(draft, pattern));
      }
  }

  for (let i = 0; i < count; i++) {
    const { template, chosen, minutes, clipped } = drafts[i];
    const focus = chosen.length
      ? template.blocks.map((block) => {
          const definition = describeFocus(block.key);
          const exerciseIds = familyIds(drafts[i], block.key);
          const availableFamilies = definition.families.filter((family) =>
            family.ids.some((id) => available.some((item) => item.id === id)),
          ).length;
          let note: string | undefined;
          if (exerciseIds.length < block.target) {
            note =
              availableFamilies < block.target
                ? 'Hay ' +
                  availableFamilies +
                  ' variantes complementarias compatibles con tu equipo, nivel y limitaciones; el tiempo y volumen pueden reducirlas aún más.'
                : 'El tiempo disponible, el volumen semanal o el límite de ' +
                  maximumFor(drafts[i]) +
                  ' ejercicios impide completar el bloque sin desplazar la base equilibrada.';
            warnings.push(
              template.name +
                ' · ' +
                definition.name +
                ': ' +
                exerciseIds.length +
                '/' +
                block.target +
                ' ejercicios de foco. ' +
                note,
            );
          }
          return {
            name: definition.name,
            muscles: [...definition.muscles],
            targetExercises: block.target,
            exerciseIds,
            ...(note ? { note } : {}),
          };
        })
      : [];
    // Abdomen is reserved earlier for budgeting, but performed after the main and accessory work.
    chosen.sort(
      (a, b) =>
        Number(getExercise(a.exerciseId).pattern === 'core') -
        Number(getExercise(b.exerciseId).pattern === 'core'),
    );
    if (clipped)
      warnings.push(
        `${template.name}: se recortaron series o accesorios para respetar tiempo, volumen semanal y cantidad de ejercicios. Más ejercicios no implica necesariamente mejor entrenamiento.`,
      );
    days.push({
      id: crypto.randomUUID(),
      weekday: schedule[i],
      name: chosen.length ? template.name : 'Recuperación activa',
      kind: chosen.length ? 'strength' : 'recovery',
      emphasis: chosen.length ? template.emphasis : 'recovery',
      focus,
      exercises: chosen,
      estimatedMinutes: chosen.length ? Math.ceil(minutes - 1e-9) : Math.min(profile.minutes, 20),
      note: chosen.length
        ? 'Incluye 5 min de entrada en calor general. Agregá aproximaciones livianas según el ejercicio y ajustá el tiempo real.'
        : 'Caminata suave o movilidad cómoda si te sentís bien. Descanso completo si hay dolor o malestar.',
    });
  }
  const free = [0, 1, 2, 3, 4, 5, 6].filter((day) => !schedule.includes(day));
  for (let i = 0; i < profile.days - count; i++)
    days.push({
      id: crypto.randomUUID(),
      weekday: free[i],
      name: 'Recuperación activa',
      kind: 'recovery',
      emphasis: 'recovery',
      focus: [],
      exercises: [],
      estimatedMinutes: Math.min(20, profile.minutes),
      note: 'Caminata tranquila, movilidad sin dolor o descanso. No suma series de fuerza.',
    });
  for (const day of days) {
    const allocation = allocateWalk(
      profile,
      day,
      day.kind === 'strength' ? day.estimatedMinutes : 0,
      readiness,
      deload,
    );
    if (allocation.walk) day.walk = allocation.walk;
    else if (day.kind === 'recovery')
      day.note =
        'Día de recuperación sin caminata programada. Revisá el motivo en los avisos; no fuerces actividad ante dolor o malestar.';
    day.estimatedMinutes = allocation.estimatedMinutes;
    if (allocation.warning) warnings.push(day.name + ': ' + allocation.warning);
  }
  if (profile.days > count)
    warnings.push(
      'Los días adicionales se destinan a recuperación activa para controlar frecuencia y fatiga.',
    );
  if (days.some((day) => day.kind === 'strength' && day.exercises.length < 3))
    warnings.push(
      'El equipo, las limitaciones o el tiempo permiten una sesión reducida. Revisá la cobertura antes de adoptarla.',
    );
  const missing = MUSCLES.filter((m) => volume[m] === 0);
  if (missing.length)
    warnings.push(
      `Sin series estimadas para: ${missing.map((m) => MUSCLE_LABELS[m]).join(', ')}. La cobertura no está garantizada con este equipo y tiempo.`,
    );
  if (profile.equipment.length === 0 || profile.equipment.every((e) => e === 'bodyweight'))
    warnings.push(
      'Sin bandas, cargas o poleas no hay un tirón progresivo adecuado en esta biblioteca. No improvises anclajes domésticos.',
    );
  const reviewAt = new Date(now);
  reviewAt.setDate(reviewAt.getDate() + 42);
  return {
    id: crypto.randomUUID(),
    createdAt: now.toISOString(),
    profileSnapshot: structuredClone(profile),
    name:
      readiness === 'poor'
        ? 'Recuperación'
        : deload
          ? 'Semana de recuperación'
          : profile.level === 'beginner'
            ? 'Tu base de fuerza'
            : splitNames[split],
    split: readiness === 'poor' ? 'Recuperación activa' : splitNames[split],
    days: days.sort((a, b) => a.weekday - b.weekday),
    warnings: unique(warnings),
    rationale: [
      profile.level === 'beginner'
        ? 'Adaptación: hasta tres sesiones de cuerpo completo, pocas series y práctica de técnica.'
        : `${splitNames[split]} distribuye el trabajo entre ${count} sesiones de fuerza.`,
      `Límite de planificación: ${cap} series equivalentes por músculo y semana (heurística conservadora, no umbral fisiológico).`,
      'Las series indirectas cuentan 0,5; no equivalen a una medición del estímulo individual.',
      'Las cargas se eligen por técnica y esfuerzo; sexo y peso corporal no determinan la carga inicial.',
      `Abdomen directo integrado al final en ${coreExposureCount} días, cuando equipo, recuperación y presupuesto lo permiten.`,
      profile.level === 'beginner'
        ? 'Hasta cinco ejercicios en sesiones breves o seis con al menos 60 minutos; primero los movimientos fundamentales.'
        : 'Días fuertes: objetivo de tres variantes complementarias por protagonista, con dosis distribuida y hasta ocho ejercicios. Días livianos: uno o dos ejercicios por foco, menos series, al menos RIR 3 y hasta seis ejercicios. No son categorías de carga absoluta.',
      profile.level === 'advanced'
        ? 'Base avanzada: hasta tres series en los movimientos principales fuertes y dos en complementos, dentro del presupuesto. La experiencia no garantiza tolerar más carga.'
        : profile.level === 'intermediate'
          ? 'Base intermedia: dos series por variante fuerte; los bloques livianos reducen variedad y series antes de añadir complejidad.'
          : 'La adaptación inicial prioriza aprendizaje y constancia sobre tres variantes por músculo.',
      profile.priorities.length
        ? 'Énfasis personal: ' +
          profile.priorities.map((m) => MUSCLE_LABELS[m]).join(', ') +
          '. Se reservaron ' +
          prioritySets +
          ' series adicionales dentro del presupuesto; la base equilibrada tiene prioridad. Revisá los avisos de cobertura.'
        : 'Sin prioridad regional: se reserva una distribución equilibrada antes de los accesorios.',
      productiveIds.size
        ? 'Se favorecen ejercicios ya practicados sin molestias.'
        : 'Primera exposición: aprendé el movimiento y elegí una carga cómoda.',
      'Revisá a las seis semanas o antes si cambian recuperación, objetivos o equipamiento.',
    ],
    reviewAt: reviewAt.toISOString(),
    deload,
    walkingVersion: 1,
  };
}

const patternLabels: Record<Pattern, string> = {
  squat: 'sentadilla',
  hinge: 'bisagra de cadera',
  'horizontal-push': 'empuje horizontal',
  'vertical-push': 'empuje vertical',
  'horizontal-pull': 'tirón horizontal',
  'vertical-pull': 'tirón vertical',
  'knee-flexion': 'flexión de rodilla',
  'knee-extension': 'extensión de rodilla',
  'chest-adduction': 'aducción de hombro',
  calf: 'gemelos',
  core: 'estabilidad del tronco',
  curl: 'flexión de codo',
  extension: 'extensión de codo',
  lateral: 'elevación lateral',
  carry: 'transporte',
  'hip-extension': 'extensión de cadera',
  'rear-delt': 'apertura posterior',
  shrug: 'encogimiento',
  wrist: 'muñeca',
};
function completeSession(session: Session): boolean {
  return (
    session.exercises.length > 0 &&
    session.exercises.every(
      (e) => e.sets.length >= e.prescription.sets && e.sets.every((s) => s.completed && s.reps > 0),
    )
  );
}
function comparable(item: SessionExercise, p: Prescription): boolean {
  return (
    (item.prescription.method ?? 'standard') === (p.method ?? 'standard') &&
    item.prescription.sets === p.sets &&
    item.prescription.repsMin === p.repsMin &&
    item.prescription.repsMax === p.repsMax &&
    item.prescription.rir === p.rir &&
    item.sets.length === p.sets
  );
}
export function recommendProgression(
  exerciseId: string,
  prescription: Prescription,
  sessions: Session[],
): Progression {
  const exercise = getExercise(exerciseId);
  const exposures = sessions
    .filter((s) => s.status === 'finished' && s.exercises.some((e) => e.exerciseId === exerciseId))
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const latest = exposures[0];
  if (!latest)
    return {
      action: 'learn',
      reason:
        'Sin historial suficiente: practicá la técnica y elegí una carga que deje las repeticiones en reserva indicadas. No estimamos kg desde tu peso corporal.',
    };
  const item = latest.exercises.find((e) => e.exerciseId === exerciseId)!;
  const recorded = item.sets.filter((s) => s.completed);
  const previousWeight = recorded.length ? recorded[0].weight : undefined;
  if (latest.discomfort.trim() || recorded.some((s) => s.pain))
    return {
      action: 'reduce',
      reason:
        'Se registraron molestias. No aumentes la carga; detené el ejercicio doloroso y buscá orientación profesional si persisten.',
    };
  if (
    latest.readiness === 'poor' ||
    latest.difficulty >= 9 ||
    recorded.some((s) => !s.technique || s.rir === 0)
  )
    return {
      action: 'reduce',
      reason:
        'La última exposición muestra esfuerzo alto o pérdida de técnica. Revisá descanso y carga; considerá reducir volumen. No se aplicó ningún cambio.',
    };
  if (
    (prescription.method ?? 'standard') !== 'standard' ||
    (item.prescription.method ?? 'standard') !== 'standard'
  )
    return {
      action: 'maintain',
      reason:
        'Los métodos tienen esfuerzos y descansos distintos. Elegí una carga cómoda para las metas actuales; no trasladamos ni aumentamos automáticamente pesos entre series tradicionales, escalera y Bilbo.',
    };
  if (prescription.reduced || item.prescription.reduced)
    return {
      action: 'maintain',
      reason:
        'La prescripción actual o la última exposición tiene dosis reducida. Conservá el propósito liviano o de recuperación; no trasladamos aumentos ni cargas de una sesión fuerte.',
    };
  if (exercise.unit === 'seconds' || previousWeight === 0)
    return {
      action: 'maintain',
      reason:
        exercise.unit === 'seconds'
          ? 'Progresá primero en segundos con buena posición. Los ejercicios por tiempo no generan aumentos de kg.'
          : 'Ejercicio sin carga externa: progresá en repeticiones o técnica; revisá una variante antes de agregar peso.',
    };
  const keep: Progression = {
    action: 'maintain',
    suggestedWeight: previousWeight,
    reason:
      'Mantené una carga controlable y avanzá hacia el techo del rango. Se requieren dos sesiones completas comparables para sugerir más peso.',
  };
  if (exposures.length < 2 || previousWeight === undefined) return keep;
  const two = exposures.slice(0, 2);
  const ready = two.every((s) => {
    const e = s.exercises.find((entry) => entry.exerciseId === exerciseId)!;
    return (
      completeSession(s) &&
      comparable(e, prescription) &&
      !s.discomfort.trim() &&
      s.readiness !== 'poor' &&
      s.difficulty < 9 &&
      e.sets.every(
        (set) =>
          set.completed &&
          set.weight === previousWeight &&
          set.reps >= prescription.repsMax &&
          set.rir >= prescription.rir &&
          set.technique &&
          !set.pain,
      )
    );
  });
  if (ready && previousWeight > 0)
    return {
      action: 'increase',
      suggestedWeight: Math.round(previousWeight * 1.025 * 100) / 100,
      reason:
        'Dos sesiones completas al techo del rango, mismo peso, buena técnica y RIR suficiente. Podés revisar un aumento aproximado de 2,5 %; adaptalo al menor incremento disponible sin forzar la técnica.',
    };
  if (exposures.length >= 3) {
    const recent = exposures
      .slice(0, 3)
      .map((s) => s.exercises.find((e) => e.exerciseId === exerciseId)!);
    const reps = recent.map((e) =>
      e.sets.filter((s) => s.completed).reduce((total, s) => total + s.reps, 0),
    );
    if (
      recent.every(
        (e) =>
          comparable(e, prescription) &&
          e.sets.every((s) => s.completed && s.weight === previousWeight),
      ) &&
      reps[0] <= reps[1] &&
      reps[1] <= reps[2]
    )
      return {
        ...keep,
        reason:
          'Tres exposiciones sin mejora de repeticiones al mismo peso. Revisá cumplimiento, descanso y recuperación antes de agregar series o carga.',
      };
  }
  return keep;
}
export function getProgramReview(plan: Plan, sessions: Session[]): string[] {
  const notes: string[] = [];
  const relevant = sessions
    .filter((s) => s.planId === plan.id && s.status === 'finished')
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const weeks = Math.max(0, (Date.now() - Date.parse(plan.createdAt)) / (7 * 24 * 60 * 60 * 1000));
  if (Date.now() >= Date.parse(plan.reviewAt))
    notes.push(
      'Llegó la revisión de seis semanas: evaluá fuerza, cumplimiento, recuperación y preferencias. Conservá los ejercicios que siguen funcionando.',
    );
  if (weeks >= 2) {
    const expected = Math.floor(weeks) * plan.days.filter((d) => d.kind === 'strength').length;
    if (expected > 0 && relevant.length / expected < 0.6)
      notes.push(
        'Hay menos sesiones registradas que las previstas. Considerá un calendario más sostenible; no compenses acumulando volumen.',
      );
  }
  if (
    relevant.slice(0, 2).length === 2 &&
    relevant.slice(0, 2).every((s) => s.difficulty >= 9 || s.readiness === 'poor')
  )
    notes.push(
      'Dos sesiones con esfuerzo o fatiga elevados: revisá recuperación y considerá una descarga temporal.',
    );
  if (
    relevant.some(
      (s) => s.discomfort.trim() || s.exercises.some((e) => e.sets.some((set) => set.pain)),
    )
  )
    notes.push('Hay molestias registradas: revisá los movimientos implicados antes de progresar.');
  if (!notes.length)
    notes.push(
      'Sin motivos suficientes para cambiar el plan. Registrá las sesiones y mantené los ejercicios que puedas ejecutar con buena técnica.',
    );
  return notes;
}
export function cardioAdvice(profile: Profile): string {
  const goals = [profile.goal, profile.secondaryGoal];
  const base =
    goals.includes('fat-loss') || goals.includes('recomposition')
      ? 'Para complementar la fuerza, podés empezar con 2–3 caminatas, bicicleta o elíptico de 15–25 minutos semanales.'
      : 'Podés complementar con 2 sesiones de caminata, bicicleta o elíptico de 10–20 minutos semanales.';
  const interval =
    profile.level === 'advanced' && profile.limitations.length === 0
      ? ' Los intervalos son opcionales tras construir una base aeróbica y cuando la recuperación lo permita; no son necesarios para perder grasa.'
      : '';
  return `${base} Usá una intensidad que permita conversar y aumentá gradualmente según tolerancia. El objetivo general de salud de 150–300 min moderados por semana se alcanza de forma progresiva, no como exigencia inicial. Reducí cardio si interfiere con tu recuperación.${interval}`;
}
