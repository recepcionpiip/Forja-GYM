import { calculateSessionVolume, VOLUME_CAPS } from './engine';
import { getExercise } from './exercises';
import { methodMinutes } from './methods';
import { MUSCLES, MUSCLE_LABELS, type Profile, type Session, type Volume } from './types';

const HOUR = 60 * 60 * 1000;
const WEEK = 7 * 24 * HOUR;
export interface SetBudget {
  allowed: boolean;
  recommended: boolean;
  reason: string;
}

/**
 * Planning estimates guide the user without preventing manual logging.
 * Reserve pending and completed work, plus seven days of direct/indirect history.
 */
export function checkAdditionalSet(
  session: Session,
  exerciseIndex: number,
  profile: Profile,
  history: Session[],
  now = Date.now(),
  reservedMinutes = 0,
): SetBudget {
  const deny = (reason: string): SetBudget => ({ allowed: false, recommended: false, reason });
  const candidate = session.exercises[exerciseIndex];
  if (
    !candidate ||
    !Number.isFinite(now) ||
    !Number.isFinite(reservedMinutes) ||
    reservedMinutes < 0 ||
    reservedMinutes > 300
  )
    return deny('No se pudo verificar el presupuesto de este ejercicio.');
  if (candidate.prescription.method && candidate.prescription.method !== 'standard')
    return deny(
      'Este método tiene un bloque fijo. Registrá sólo sus tramos previstos; no agregues series.',
    );
  if (session.status !== 'active') return deny('Continuá la sesión para agregar series.');
  if (candidate.sets.length >= 6)
    return deny('El límite de registro es de seis series por ejercicio.');
  if (
    session.discomfort.trim() ||
    session.exercises.some((item) => item.sets.some((set) => set.pain))
  )
    return deny(
      'Registraste molestias. No agregues trabajo; detené el ejercicio doloroso y revisá cómo te sentís.',
    );

  const warnings: string[] = [];
  if (session.readiness !== 'good')
    warnings.push('Por el cansancio que indicaste, te recomendamos mantener las series previstas.');
  else if (
    candidate.prescription.reduced ||
    candidate.prescription.sets < 2 ||
    candidate.prescription.rir >= 4
  )
    warnings.push('El plan prevé una dosis reducida. Te recomendamos mantenerla.');

  const exercise = getExercise(candidate.exerciseId);
  const recent = history.filter((item) => {
    const end = item.finishedAt ? Date.parse(item.finishedAt) : Number.NaN;
    return (
      item.id !== session.id &&
      item.status === 'finished' &&
      Number.isFinite(end) &&
      end > now - WEEK &&
      end <= now
    );
  });
  const sameMusclesRecently = recent.some(
    (item) =>
      now - Date.parse(item.finishedAt!) < 48 * HOUR &&
      item.exercises.some(
        (entry) =>
          entry.sets.some(
            (set) =>
              set.completed &&
              Number.isFinite(set.reps) &&
              set.reps > 0 &&
              Number.isFinite(set.weight) &&
              set.weight >= 0,
          ) &&
          getExercise(entry.exerciseId).primary.some((muscle) => exercise.primary.includes(muscle)),
      ),
  );
  if (sameMusclesRecently)
    warnings.push('Trabajaste este grupo en las últimas 48 horas. Priorizá la recuperación.');

  const projected: Volume = calculateSessionVolume(recent);
  for (const [index, entry] of session.exercises.entries()) {
    const item = getExercise(entry.exerciseId);
    const count = entry.sets.length + (index === exerciseIndex ? 1 : 0);
    item.primary.forEach((muscle) => {
      projected[muscle] += count;
    });
    item.secondary
      .filter((muscle) => !item.primary.includes(muscle))
      .forEach((muscle) => {
        projected[muscle] += count * 0.5;
      });
  }
  const cap = VOLUME_CAPS[profile.level];
  const over = MUSCLES.filter(
    (muscle) =>
      projected[muscle] > cap &&
      (exercise.primary.includes(muscle) || exercise.secondary.includes(muscle)),
  );
  if (over.length)
    warnings.push(
      `Superarías la referencia de ${cap} series equivalentes en siete días para ${over.map((muscle) => MUSCLE_LABELS[muscle]).join(', ')}, incluyendo las pendientes.`,
    );
  const estimatedMinutes =
    5 +
    reservedMinutes +
    session.exercises.reduce(
      (minutes, entry, index) =>
        minutes +
        methodMinutes({
          ...entry.prescription,
          sets: entry.sets.length + (index === exerciseIndex ? 1 : 0),
        }),
      0,
    );
  if (estimatedMinutes > profile.minutes + 1e-9)
    warnings.push(
      `La sesión superaría los ${profile.minutes} minutos previstos${reservedMinutes ? ` con ${reservedMinutes} min reservados para caminar` : ''}.`,
    );
  return {
    allowed: true,
    recommended: warnings.length === 0,
    reason: warnings.join(' '),
  };
}
