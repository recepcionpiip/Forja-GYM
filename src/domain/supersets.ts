import { getExercise } from './exercises';
import { methodAvailability, methodOf } from './methods';
import type { Profile, Session, SessionExercise } from './types';

export function oppositePair(a: string, b: string): boolean {
  const x = getExercise(a).pattern,
    y = getExercise(b).pattern;
  return (
    (x === 'horizontal-push' && y === 'horizontal-pull') ||
    (y === 'horizontal-push' && x === 'horizontal-pull') ||
    (x === 'curl' && y === 'extension') ||
    (y === 'curl' && x === 'extension')
  );
}
export const hasResults = (e: SessionExercise) =>
  e.sets.some(
    (s) =>
      s.completed ||
      s.weight !== 0 ||
      s.reps !== 0 ||
      s.technique ||
      s.pain ||
      s.rir !== e.prescription.rir,
  );
export function supersetAvailability(
  session: Session,
  a: number,
  b: number,
  profile: Profile,
  history: Session[],
  now = Date.now(),
  reserved = 0,
) {
  const x = session.exercises[a],
    y = session.exercises[b];
  const deny = (reason: string) => ({ allowed: false, reason });
  if (!x || !y || a === b || !oppositePair(x.exerciseId, y.exerciseId))
    return deny('Elegí empuje/remo o bíceps/tríceps compatibles.');
  if (x.sets.length !== y.sets.length)
    return deny('Ambos ejercicios necesitan la misma cantidad de series.');
  if (Math.min(x.prescription.restSeconds, y.prescription.restSeconds) < 60)
    return deny('La pareja requiere descansos de origen de al menos 60 segundos.');
  for (const i of [a, b]) {
    const check = methodAvailability('superset', session, i, profile, history, now, reserved);
    if (!check.allowed) return check;
  }
  return {
    allowed: true,
    reason:
      'Alterná A y B sin sumar series. Transición 15 s; descanso después de B. Revisá equipo y cargas.',
  };
}
export function applySuperset(
  session: Session,
  a: number,
  b: number,
  profile: Profile,
  history: Session[],
  now = Date.now(),
  reserved = 0,
): Session {
  const check = supersetAvailability(session, a, b, profile, history, now, reserved);
  if (!check.allowed) throw new Error(check.reason);
  return {
    ...session,
    restEndsAt: undefined,
    exercises: session.exercises.map((e, i) =>
      i !== a && i !== b
        ? e
        : {
            ...e,
            basePrescription: { ...e.prescription },
            prescription: {
              ...e.prescription,
              method: 'superset',
              methodVersion: 1,
              rir: 3,
              supersetPartnerId: session.exercises[i === a ? b : a].exerciseId,
            },
            sets: e.sets.map((s) => ({ ...s, rir: 3 })),
          },
    ),
  };
}
export function supersetIndices(session: Session): number[] {
  return session.exercises.flatMap((e, i) => (methodOf(e.prescription) === 'superset' ? [i] : []));
}
export function removeSuperset(session: Session): Session {
  const indices = supersetIndices(session);
  if (
    session.status !== 'active' ||
    indices.length !== 2 ||
    indices.some((i) => hasResults(session.exercises[i]))
  )
    throw new Error(
      'Desarmar requiere sesión activa y ambos ejercicios sin datos. Podés guardar una sesión parcial.',
    );
  return {
    ...session,
    restEndsAt: undefined,
    exercises: session.exercises.map((e, i) =>
      !indices.includes(i)
        ? e
        : {
            ...e,
            prescription: e.basePrescription!,
            basePrescription: undefined,
            sets: e.sets.map((s) => ({ ...s, rir: e.basePrescription!.rir })),
          },
    ),
  };
}
export function nextSupersetSet(
  session: Session,
): { exerciseIndex: number; setIndex: number } | undefined {
  const indices = supersetIndices(session);
  if (indices.length !== 2) return;
  for (let n = 0; n < session.exercises[indices[0]].sets.length; n++)
    for (const i of indices)
      if (!session.exercises[i].sets[n].completed) return { exerciseIndex: i, setIndex: n };
}
export function supersetRest(session: Session, index: number): number {
  const indices = supersetIndices(session);
  return index === indices[0]
    ? 15
    : Math.max(90, ...indices.map((i) => session.exercises[i].prescription.restSeconds));
}
