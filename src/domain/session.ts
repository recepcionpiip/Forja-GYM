import { calculateSessionVolume, VOLUME_CAPS } from './engine';
import { getExercise } from './exercises';
import type { Exercise, LoggedSet, Muscle, Plan, PlanDay, Session, SessionExercise } from './types';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

function performed(set: LoggedSet): boolean {
  return (
    set.completed &&
    Number.isFinite(set.reps) &&
    set.reps > 0 &&
    Number.isFinite(set.weight) &&
    set.weight >= 0
  );
}

function contributions(exercise: Exercise): Map<Muscle, number> {
  const result = new Map<Muscle, number>();
  exercise.secondary.forEach((muscle) => result.set(muscle, 0.5));
  exercise.primary.forEach((muscle) => result.set(muscle, 1));
  return result;
}

/**
 * Applies conservative start-of-session safeguards to a copy of the prescription.
 * Time windows are product heuristics, not measurements of physiological recovery.
 * No load recommendation is automatically copied into a new set.
 */
export function prepareSession(
  plan: Plan,
  day: PlanDay,
  history: Session[],
  readiness: 'good' | 'tired' | 'poor' | 'symptoms',
  now = Date.now(),
  options: { allowRecoveryOverride?: boolean } = {},
): { session: Session | null; warnings: string[]; canOverrideRecovery?: boolean } {
  const warnings: string[] = [];
  const override = options.allowRecoveryOverride === true;
  let recoveryRestricted = false;
  if (!Number.isFinite(now)) throw new Error('La fecha de inicio no es válida.');
  if (day.kind !== 'strength') {
    return {
      session: null,
      warnings: ['Este día está destinado a recuperación, sin sesión de fuerza.'],
    };
  }
  if (!plan.days.some((item) => item.id === day.id)) {
    return { session: null, warnings: ['El día no pertenece al programa seleccionado.'] };
  }

  const recent = history.filter((session) => {
    const finished = session.finishedAt ? Date.parse(session.finishedAt) : Number.NaN;
    return (
      session.status === 'finished' &&
      Number.isFinite(finished) &&
      finished > now - WEEK &&
      finished <= now
    );
  });
  const withinDay = recent.filter((session) => now - Date.parse(session.finishedAt!) < DAY);
  const recentPain = withinDay.some(
    (session) =>
      session.discomfort.trim() ||
      session.exercises.some((item) => item.sets.some((set) => set.pain)),
  );
  if (recentPain) {
    warnings.push(
      'Registraste molestias en las últimas 24 horas. Hoy no se prepara fuerza: detené la actividad dolorosa y buscá orientación profesional antes de retomarla.',
    );
  }
  if (readiness === 'symptoms') {
    warnings.push(
      'Indicás dolor, mareo o malestar. No inicies fuerza; detenete y buscá orientación si los síntomas persisten o son intensos.',
    );
    return { session: null, warnings };
  }
  if (recentPain) return { session: null, warnings };
  if (readiness === 'poor') {
    warnings.push(
      'Indicás recuperación muy baja. Se propone descanso; sólo actividad suave si te sentís bien y sin dolor.',
    );
  }
  if (readiness === 'poor' && !override)
    return { session: null, warnings, canOverrideRecovery: true };
  if (override)
    warnings.push(
      'Elegiste entrenar pese a la recomendación de descanso: una serie por ejercicio y al menos RIR 4. No aumentes cargas ni fuerces ante dolor o malestar.',
    );

  const sameDayMuscles = new Set<Muscle>();
  const recentMuscles = new Set<Muscle>();
  for (const session of recent) {
    const elapsed = now - Date.parse(session.finishedAt!);
    if (elapsed >= 2 * DAY) continue;
    for (const item of session.exercises) {
      if (!item.sets.some(performed)) continue;
      const exercise = getExercise(item.exerciseId);
      exercise.primary.forEach((muscle) => {
        recentMuscles.add(muscle);
        if (elapsed < DAY) sameDayMuscles.add(muscle);
      });
    }
  }

  if (readiness === 'tired') {
    warnings.push(
      'Preparación cansada: se reducen las series aproximadamente a la mitad y se dejan al menos 4 repeticiones en reserva. No se cambian cargas automáticamente.',
    );
  }
  const volume = calculateSessionVolume(recent);
  const cap = VOLUME_CAPS[plan.profileSnapshot.level];
  const prepared: SessionExercise[] = [];
  for (const original of day.exercises) {
    const exercise = getExercise(original.exerciseId);
    if (!override && exercise.primary.some((muscle) => sameDayMuscles.has(muscle))) {
      recoveryRestricted = true;
      warnings.push(
        `${exercise.name}: se omite porque comparte un músculo principal trabajado hace menos de 24 horas. El intervalo es una precaución, no una medición de recuperación.`,
      );
      continue;
    }

    const prescription = { ...original };
    if (override) {
      prescription.sets = 1;
      prescription.rir = Math.max(prescription.rir, 4);
      prescription.reduced = true;
      prescription.method = 'standard';
      delete prescription.methodVersion;
      delete prescription.supersetPartnerId;
    }
    if (readiness === 'tired') {
      prescription.sets = Math.max(1, Math.ceil(prescription.sets / 2));
      prescription.rir = Math.max(prescription.rir, 4);
    }
    if (exercise.primary.some((muscle) => recentMuscles.has(muscle))) {
      prescription.sets = Math.min(prescription.sets, 1);
      prescription.rir = Math.max(prescription.rir, 4);
      warnings.push(
        `${exercise.name}: una serie y al menos RIR 4 por trabajo del mismo músculo principal en las últimas 48 horas. Ajustá según cómo te sientas; no garantiza recuperación.`,
      );
    }

    const factors = contributions(exercise);
    const requested = prescription.sets;
    while (
      !override &&
      prescription.sets > 0 &&
      [...factors].some(([muscle, factor]) => volume[muscle] + prescription.sets * factor > cap)
    ) {
      prescription.sets -= 1;
    }
    if (prescription.sets < requested) {
      recoveryRestricted = true;
      warnings.push(
        `${exercise.name}: ${prescription.sets ? `se ajusta a ${prescription.sets} series` : 'se omite'} para respetar el presupuesto móvil de ${cap} series equivalentes por músculo en siete días, incluido trabajo indirecto. Es una estimación de planificación.`,
      );
    }
    if (
      override &&
      [...factors].some(([muscle, factor]) => volume[muscle] + prescription.sets * factor > cap)
    ) {
      warnings.push(
        `${exercise.name}: la sesión voluntaria supera el presupuesto orientativo de siete días. Sigue recomendándose descansar; ese presupuesto no mide tu recuperación real.`,
      );
    }
    if (!prescription.sets) continue;
    if (prescription.sets < original.sets || prescription.rir > original.rir)
      prescription.reduced = true;
    for (const [muscle, factor] of factors) volume[muscle] += prescription.sets * factor;
    prepared.push({
      exerciseId: exercise.id,
      exerciseName: exercise.name,
      prescription,
      sets: Array.from({ length: prescription.sets }, () => ({
        id: crypto.randomUUID(),
        weight: 0,
        reps: 0,
        rir: prescription.rir,
        completed: false,
        technique: false,
        pain: false,
      })),
    });
  }

  if (!prepared.length) {
    warnings.push(
      'No queda trabajo de fuerza compatible con la recuperación reciente y el presupuesto de volumen. Se propone recuperación o descanso, sin crear una sesión vacía.',
    );
    return { session: null, warnings, canOverrideRecovery: !override && recoveryRestricted };
  }

  return {
    session: {
      id: crypto.randomUUID(),
      planId: plan.id,
      dayId: day.id,
      name: day.name,
      startedAt: new Date(now).toISOString(),
      status: 'active',
      exercises: prepared,
      elapsedSeconds: 0,
      runningSince: now,
      lastActivityAt: now,
      difficulty: 0,
      discomfort: '',
      readiness,
      ...(override ? { recoveryOverride: true } : {}),
    },
    warnings,
    canOverrideRecovery: !override && recoveryRestricted,
  };
}
