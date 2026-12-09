import { calculateSessionVolume, VOLUME_CAPS } from './engine';
import { getExercise } from './exercises';
import { methodMinutes } from './methods';
import { MUSCLES, MUSCLE_LABELS, type Profile, type Session, type Volume } from './types';

const HOUR = 60 * 60 * 1000;
const WEEK = 7 * 24 * HOUR;
export interface SetBudget {
  allowed: boolean;
  reason: string;
}

/**
 * Acceptance: an extra set reserves all draft sets (pending and completed),
 * includes actual direct/indirect work in the preceding seven days, and cannot
 * undo a recovery reduction. These are planning safeguards, not recovery tests.
 */
export function checkAdditionalSet(
  session: Session,
  exerciseIndex: number,
  profile: Profile,
  history: Session[],
  now = Date.now(),
  reservedMinutes = 0,
): SetBudget {
  const deny = (reason: string): SetBudget => ({ allowed: false, reason });
  const candidate = session.exercises[exerciseIndex];
  if (
    !candidate ||
    !Number.isFinite(now) ||
    !Number.isFinite(reservedMinutes) ||
    reservedMinutes < 0 ||
    reservedMinutes > profile.minutes
  )
    return deny('No se pudo verificar el presupuesto de este ejercicio.');
  if (candidate.prescription.method && candidate.prescription.method !== 'standard')
    return deny(
      'Este método tiene un bloque fijo. Registrá sólo sus tramos previstos; no agregues series.',
    );
  if (session.status !== 'active') return deny('Continuá la sesión para agregar series.');
  if (candidate.sets.length >= 6)
    return deny('El límite de registro es de seis series por ejercicio.');
  if (session.readiness !== 'good')
    return deny(
      'Esta sesión prioriza la recuperación. Conservá el volumen reducido en lugar de agregar series.',
    );
  if (
    session.discomfort.trim() ||
    session.exercises.some((item) => item.sets.some((set) => set.pain))
  )
    return deny(
      'Registraste molestias. No agregues trabajo; detené el ejercicio doloroso y revisá cómo te sentís.',
    );

  // Two sets are a normal dose for intermediate focus work and advanced accessories.
  // Explicit reduction metadata, recovery effort and one-set prescriptions remain protected.
  const baseline = 2;
  if (
    candidate.prescription.reduced ||
    candidate.prescription.sets < baseline ||
    candidate.prescription.rir >= 4
  )
    return deny(
      'Este ejercicio tiene una prescripción reducida por tiempo, volumen o recuperación. Conservá ese límite durante esta sesión.',
    );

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
    return deny(
      'Este músculo principal tiene trabajo registrado en las últimas 48 horas. Conservá las series previstas; el intervalo es una precaución, no una medición de recuperación.',
    );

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
  const over = MUSCLES.filter((muscle) => projected[muscle] > cap);
  if (over.length)
    return deny(
      `La serie superaría el presupuesto de ${cap} series equivalentes en siete días para ${over.map((muscle) => MUSCLE_LABELS[muscle]).join(', ')}. También reservamos el trabajo pendiente de esta sesión.`,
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
    return deny(
      `La serie superaría los ${profile.minutes} minutos disponibles. La estimación incluye calentamiento, descansos, todos los ejercicios del borrador y ${reservedMinutes} min reservados para la caminata.`,
    );
  return {
    allowed: true,
    reason:
      'Hay presupuesto para una serie adicional, considerando trabajo directo, indirecto y series pendientes.',
  };
}
