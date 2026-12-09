import { exercises, getExercise } from './exercises';
import {
  MUSCLES,
  MUSCLE_LABELS,
  type Exercise,
  type Level,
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
function compatible(item: Exercise, profile: Profile): boolean {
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
];
const lower: Pattern[] = ['squat', 'hinge', 'knee-flexion', 'hip-extension', 'calf', 'core'];
const push: Pattern[] = ['horizontal-push', 'vertical-push', 'lateral', 'extension'];
const pull: Pattern[] = ['vertical-pull', 'horizontal-pull', 'rear-delt', 'curl', 'shrug'];
function templates(split: Split, index: number): { name: string; patterns: Pattern[] } {
  if (split === 'full-body')
    return {
      name: `Cuerpo completo ${String.fromCharCode(65 + (index % 2))}`,
      patterns:
        index % 2 === 0
          ? ['squat', 'horizontal-push', 'horizontal-pull', 'hinge', 'core', 'calf']
          : ['squat', 'horizontal-push', 'vertical-pull', 'knee-flexion', 'hip-extension', 'core'],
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
    { name: 'Pecho y tríceps', patterns: ['horizontal-push', 'extension', 'core'] as Pattern[] },
    {
      name: 'Espalda',
      patterns: ['vertical-pull', 'horizontal-pull', 'rear-delt', 'shrug'] as Pattern[],
    },
    { name: 'Piernas', patterns: lower },
    {
      name: 'Hombros y brazos',
      patterns: ['vertical-push', 'lateral', 'curl', 'extension', 'wrist'] as Pattern[],
    },
    {
      name: 'Cadena posterior y abdomen',
      patterns: ['hip-extension', 'knee-flexion', 'calf', 'core', 'carry'] as Pattern[],
    },
  ][index % 5];
}
function chooseSplit(profile: Profile, warnings: string[]): { split: Split; count: number } {
  const automatic: Split =
    profile.level === 'beginner' || profile.days <= 3
      ? 'full-body'
      : profile.days === 4
        ? 'upper-lower'
        : profile.days >= 6 && profile.level === 'advanced'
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
          ? profile.level === 'advanced' && profile.days >= 6
            ? 6
            : 3
          : 5;
  return { split, count };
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
    sets: deload ? 1 : profile.level === 'beginner' ? 2 : 3,
    repsMin: item.unit === 'seconds' ? 20 : strength ? 5 : endurance ? 12 : 8,
    repsMax: item.unit === 'seconds' ? 40 : strength ? 8 : endurance ? 18 : 12,
    rir: deload ? 4 : profile.level === 'beginner' ? 3 : 2,
    restSeconds: strength ? 150 : item.pattern === 'core' || item.pattern === 'calf' ? 60 : 90,
  };
}
function exerciseMinutes(p: Prescription): number {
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
  for (let i = 0; i < count; i++) {
    const template = templates(split, i);
    let minutes = 5; // General warm-up; loading warm-up may require extra user time.
    const chosen: Prescription[] = [];
    const used = new Set<string>();
    if (readiness !== 'poor') {
      const patterns = [...template.patterns];
      // Priorities break ties after the first three foundational patterns; never erase balance.
      const foundation = patterns.splice(0, 3);
      patterns.sort(
        (a, b) =>
          Number(
            available.some(
              (e) => e.pattern === b && e.primary.some((m) => profile.priorities.includes(m)),
            ),
          ) -
          Number(
            available.some(
              (e) => e.pattern === a && e.primary.some((m) => profile.priorities.includes(m)),
            ),
          ),
      );
      for (const pattern of [...foundation, ...patterns]) {
        if (profile.level === 'beginner' && chosen.length >= 5) break;
        const candidates = available
          .filter((e) => e.pattern === pattern && !used.has(e.id))
          .sort((a, b) => {
            const score = (e: Exercise) =>
              Number(productiveIds.has(e.id)) * 20 +
              e.primary.filter((m) => profile.priorities.includes(m)).length * 5 +
              Number(e.equipment.includes('machine')) * 3 +
              Number(e.equipment.includes('cable')) * 2 -
              Number(e.id === 'body-hinge');
            return score(b) - score(a);
          });
        let selected: Prescription | undefined;
        for (const item of candidates) {
          const p = prescription(item, profile, deload);
          while (p.sets > 0) {
            const projected = { ...volume };
            addVolume(projected, item, p.sets);
            if (
              MUSCLES.every((m) => projected[m] <= cap) &&
              minutes + exerciseMinutes(p) <= profile.minutes
            ) {
              selected = p;
              break;
            }
            p.sets--;
          }
          if (selected) break;
        }
        if (selected) {
          chosen.push(selected);
          used.add(selected.exerciseId);
          minutes += exerciseMinutes(selected);
          addVolume(volume, getExercise(selected.exerciseId), selected.sets);
        } else if (!candidates.length)
          warnings.push(
            `Sin alternativa compatible para el patrón ${patternLabels[pattern]}. No se reemplazó por un ejercicio de otro patrón.`,
          );
      }
    }
    days.push({
      id: crypto.randomUUID(),
      weekday: schedule[i],
      name: chosen.length ? template.name : 'Recuperación activa',
      kind: chosen.length ? 'strength' : 'recovery',
      exercises: chosen,
      estimatedMinutes: chosen.length ? Math.ceil(minutes) : Math.min(profile.minutes, 20),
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
      exercises: [],
      estimatedMinutes: Math.min(20, profile.minutes),
      note: 'Caminata tranquila, movilidad sin dolor o descanso. No suma series de fuerza.',
    });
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
      productiveIds.size
        ? 'Se favorecen ejercicios ya practicados sin molestias.'
        : 'Primera exposición: aprendé el movimiento y elegí una carga cómoda.',
      'Revisá a las seis semanas o antes si cambian recuperación, objetivos o equipamiento.',
    ],
    reviewAt: reviewAt.toISOString(),
    deload,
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
