import { getAlternatives } from './engine';
import { getExercise } from './exercises';
import type { Profile, Session, SessionExercise } from './types';

export function isExerciseComplete(entry: SessionExercise): boolean {
  return entry.sets.length > 0 && entry.sets.every((set) => set.completed);
}

export function substitutionBlock(session: Session, index: number): string {
  const entry = session.exercises[index];
  if (!entry) return 'No se encontró el ejercicio.';
  if (session.status !== 'active') return 'Continuá la sesión para cambiar un ejercicio.';
  if (entry.sets.some((set) => set.completed))
    return 'Ya registraste series. Se conservan en este ejercicio; sólo podés cambiar ejercicios sin series completadas.';
  if ((entry.prescription.method ?? 'standard') !== 'standard')
    return 'Primero volvé al método tradicional o desarmá la superserie, antes de registrar datos.';
  return '';
}

export function sessionAlternatives(session: Session, index: number, profile: Profile) {
  const entry = session.exercises[index];
  if (!entry) return [];
  const used = new Set(session.exercises.map((item) => item.exerciseId));
  return getAlternatives(entry.exerciseId, profile).filter((item) => !used.has(item.id));
}

export function hasPendingExerciseData(entry: SessionExercise): boolean {
  return entry.sets.some(
    (set) =>
      set.weight !== 0 ||
      set.reps !== 0 ||
      set.rir !== entry.prescription.rir ||
      set.technique ||
      set.pain,
  );
}

/** Replace only today's unstarted exercise. Never transfer loads or completed results. */
export function replaceSessionExercise(
  session: Session,
  index: number,
  replacementId: string,
  profile: Profile,
): Session {
  const block = substitutionBlock(session, index);
  if (block) throw new Error(block);
  if (!sessionAlternatives(session, index, profile).some((item) => item.id === replacementId))
    throw new Error('Elegí una alternativa compatible que no esté en esta sesión.');
  const previous = session.exercises[index];
  const replacement = getExercise(replacementId);
  return {
    ...session,
    exercises: session.exercises.map((entry, position) =>
      position !== index
        ? entry
        : {
            exerciseId: replacementId,
            exerciseName: replacement.name,
            prescription: { ...previous.prescription, exerciseId: replacementId },
            sets: previous.sets.map(() => ({
              id: crypto.randomUUID(),
              weight: 0,
              reps: 0,
              rir: previous.prescription.rir,
              completed: false,
              technique: false,
              pain: false,
            })),
          },
    ),
  };
}
