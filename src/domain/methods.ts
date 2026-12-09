import { calculateSessionVolume, compatible, exerciseMinutes, VOLUME_CAPS } from './engine';
import { getExercise } from './exercises';
import {
  MUSCLES,
  MUSCLE_LABELS,
  type Prescription,
  type Profile,
  type Session,
  type TrainingMethod,
} from './types';

export const METHOD_INFO: Record<
  TrainingMethod,
  { name: string; summary: string; instructions: string[] }
> = {
  tempo: {
    name: 'Tempo 3–1–1–0',
    summary: 'Retorno controlado 3 s · pausa 1 s · empuje o tirón 1 s · sin pausa final.',
    instructions: [
      'Controlá la fase excéntrica durante 3 segundos, pausá 1 segundo y realizá el esfuerzo en 1 segundo. Sin rebotes ni aguantar la respiración.',
      'Es una guía, no una medición del movimiento. Elegí una carga cómoda con RIR 3; no hace falta llegar al fallo.',
    ],
  },
  superset: {
    name: 'Superserie A/B',
    summary: 'Alterná una serie de A y una de B; descansá después de B.',
    instructions: [
      'Usá el bloque de superseries para elegir dos ejercicios compatibles.',
      'Prepará ambos puestos sin bloquear el equipo de otras personas. Podés prolongar la transición o guardar una sesión parcial si lo necesitás.',
    ],
  },
  standard: {
    name: 'Series tradicionales',
    summary: 'La base para aprender, registrar y progresar con un esfuerzo controlado.',
    instructions: [
      'Completá el rango previsto dejando repeticiones en reserva.',
      'Descansá lo necesario para conservar técnica. La carga se revisa con tu historial.',
    ],
  },
  ladder: {
    name: 'Escalera 3–7',
    summary:
      'Una vuelta de 3, 4, 5, 6 y 7 repeticiones: 25 en total. 15 s entre tramos y 90 s al terminar.',
    instructions: [
      'Variante FORJA de una vuelta. El protocolo 3/7 estudiado usó dos bloques y 150 s entre ellos; esta variante no es idéntica.',
      'Elegí una carga ligera que permita toda la escalera con al menos RIR 3. Mantenela si la técnica y el esfuerzo lo permiten; no se calcula desde tu 1RM.',
      'Reemplaza las series de este ejercicio. Se reservan cinco unidades de volumen por precaución, no como equivalencia fisiológica a cinco series tradicionales.',
      'Si perdés técnica, aparece dolor o no conservás repeticiones en reserva, detené la escalera. Podés guardar sólo lo realizado; no hay obligación de llegar a siete.',
    ],
  },
  bilbo: {
    name: 'Bilbo adaptado',
    summary:
      'Primera serie larga de 15–50 repeticiones en press de pecho en máquina; después, las series habituales restantes.',
    instructions: [
      'Adaptación inicial inspirada en Bilbo, no el ciclo oficial. Sólo en press de pecho en máquina conocida; no se programa banca libre ni un test de 1RM.',
      'Elegí una carga liviana, empujá con intención rápida y controlá el regreso sin rebotes. Terminá con RIR 3 o antes si cambia la técnica, aunque no llegues a 15.',
      'Descansá tres minutos tras la serie larga. Las siguientes conservan el rango habitual con una carga elegida por vos; no heredan automáticamente el peso de la serie larga.',
      'La serie larga reemplaza la primera tradicional. No se añaden las 5–10 series accesorias del método original ni aumentos fijos de kilos.',
    ],
  },
};

const DAY = 24 * 60 * 60 * 1000;
export const LADDER_EXERCISES = [
  'chest-press',
  'machine-row',
  'lat-pulldown',
  'machine-pulldown',
  'cable-curl',
  'cable-triceps',
  'leg-curl',
];
const ladderExercises = new Set(LADDER_EXERCISES);
export const methodOf = (p: Prescription): TrainingMethod => p.method ?? 'standard';

export function getSetTarget(
  p: Prescription,
  index: number,
): { label: string; repsMin: number; repsMax: number; restSeconds: number } {
  if (methodOf(p) === 'ladder') {
    const reps = Math.min(7, 3 + Math.max(0, index));
    return {
      label: `Tramo ${index + 1}`,
      repsMin: reps,
      repsMax: reps,
      restSeconds: index < 4 ? 15 : 90,
    };
  }
  if (methodOf(p) === 'bilbo' && index === 0)
    return { label: 'Serie larga', repsMin: 15, repsMax: 50, restSeconds: 180 };
  return {
    label: `Serie ${index + 1}`,
    repsMin: p.repsMin,
    repsMax: p.repsMax,
    restSeconds: p.restSeconds,
  };
}

/** Duration estimate uses the upper target, including the final rest and transition. */
export function methodMinutes(p: Prescription): number {
  if (methodOf(p) === 'superset') return exerciseMinutes(p);
  if (methodOf(p) === 'tempo')
    return 1 + (p.sets * (Math.max(40, p.repsMax * 5) + p.restSeconds)) / 60;
  if (methodOf(p) === 'standard') return exerciseMinutes(p);
  let seconds = 60;
  for (let i = 0; i < p.sets; i++) {
    const target = getSetTarget(p, i);
    seconds += target.repsMax * 3 + target.restSeconds;
  }
  return seconds / 60;
}

function proposedPrescription(method: TrainingMethod, original: Prescription): Prescription {
  if (method === 'standard') return { ...original, method: 'standard', methodVersion: undefined };
  return {
    ...original,
    method,
    methodVersion: 1,
    sets: method === 'ladder' ? 5 : original.sets,
    rir: 3,
  };
}

export function methodAvailability(
  method: TrainingMethod,
  session: Session,
  exerciseIndex: number,
  profile: Profile,
  history: Session[],
  now = Date.now(),
  reservedMinutes = 0,
): { allowed: boolean; reason: string } {
  const deny = (reason: string) => ({ allowed: false, reason });
  const entry = session.exercises[exerciseIndex];
  if (
    !entry ||
    !Number.isFinite(now) ||
    !(method in METHOD_INFO) ||
    !Number.isFinite(reservedMinutes) ||
    reservedMinutes < 0 ||
    reservedMinutes > profile.minutes
  )
    return deny('No se pudo verificar este método.');
  if (session.status !== 'active') return deny('Continuá la sesión para elegir un método.');
  if (
    entry.sets.some(
      (s) =>
        s.completed ||
        s.weight !== 0 ||
        s.reps !== 0 ||
        s.technique ||
        s.pain ||
        s.rir !== entry.prescription.rir,
    )
  )
    return deny(
      'Ya ingresaste datos en este ejercicio. Conservá su método para no perder ni reinterpretar registros.',
    );
  if (method === methodOf(entry.prescription)) return deny('Este método ya está seleccionado.');
  if (methodOf(entry.prescription) === 'superset')
    return deny('Desarmá la pareja desde el bloque de superseries antes de cambiar el método.');
  if (method === 'standard') {
    const restored = entry.basePrescription ?? entry.prescription;
    const restoredMinutes =
      5 +
      reservedMinutes +
      session.exercises.reduce(
        (sum, item, index) =>
          sum +
          methodMinutes(
            index === exerciseIndex
              ? { ...restored, method: 'standard' }
              : { ...item.prescription, sets: item.sets.length },
          ),
        0,
      );
    if (restoredMinutes > profile.minutes + 1e-9)
      return deny(
        'Restaurar las series originales excedería el tiempo disponible, incluida la caminata reservada. Revisá las series adicionales de otros ejercicios antes de restaurarlas.',
      );
    return {
      allowed: true,
      reason: 'Restaurar las series originales sin cambiar el programa ni el historial.',
    };
  }
  if (methodOf(entry.prescription) !== 'standard')
    return deny('Volvé primero a las series tradicionales antes de elegir otro método especial.');
  if (profile.age < 18 || profile.level === 'beginner')
    return deny('En la etapa inicial se priorizan series tradicionales y aprendizaje de técnica.');
  if (profile.limitations.length || profile.limitationNotes.trim())
    return deny(
      'Con limitaciones declaradas, conservá el método tradicional y revisá otras técnicas con un profesional.',
    );
  if (
    session.readiness !== 'good' ||
    session.discomfort.trim() ||
    session.exercises.some((e) => e.sets.some((s) => s.pain))
  )
    return deny('Los métodos especiales requieren buena recuperación y ausencia de molestias.');
  if (
    session.exercises.some((e, i) => i !== exerciseIndex && methodOf(e.prescription) !== 'standard')
  )
    return deny('Probá como máximo un ejercicio con método especial por sesión.');
  const original = entry.basePrescription ?? entry.prescription;
  if (
    original.reduced ||
    original.rir >= 4 ||
    original.sets < 2 ||
    entry.sets.length !== entry.prescription.sets
  )
    return deny(
      'Conservá la prescripción ajustada por tiempo, volumen o recuperación; no cambies el método tras agregar o quitar series.',
    );
  const exercise = getExercise(entry.exerciseId);
  if (
    !compatible(exercise, profile) ||
    exercise.unit !== 'reps' ||
    (method === 'bilbo' ? exercise.id !== 'chest-press' : !ladderExercises.has(exercise.id))
  )
    return deny(
      method === 'bilbo'
        ? 'Esta adaptación de Bilbo sólo está disponible para press de pecho en máquina.'
        : 'Este método sólo se ofrece en los ejercicios compatibles de máquinas o poleas.',
    );
  const past = history.filter(
    (s) =>
      s.id !== session.id &&
      s.status === 'finished' &&
      s.finishedAt &&
      Date.parse(s.finishedAt) <= now,
  );
  const recent = past.filter((s) => Date.parse(s.finishedAt!) > now - 7 * DAY);
  if (
    recent.some(
      (s) =>
        now - Date.parse(s.finishedAt!) < 2 * DAY &&
        s.exercises.some(
          (e) =>
            e.sets.some((set) => set.completed && set.reps > 0) &&
            getExercise(e.exerciseId).primary.some((m) => exercise.primary.includes(m)),
        ),
    )
  )
    return deny(
      'Hay trabajo del mismo músculo principal en las últimas 48 horas. Conservá las series tradicionales.',
    );
  if (
    recent.some(
      (s) =>
        now - Date.parse(s.finishedAt!) < DAY &&
        (s.discomfort.trim() || s.exercises.some((e) => e.sets.some((set) => set.pain))),
    )
  )
    return deny('Registraste molestias recientemente. No incorpores métodos especiales.');
  const exposures = past
    .filter(
      (s) =>
        now - Date.parse(s.finishedAt!) <= 90 * DAY &&
        s.exercises.some((e) => e.exerciseId === entry.exerciseId),
    )
    .sort((a, b) => Date.parse(b.finishedAt!) - Date.parse(a.finishedAt!))
    .slice(0, 2);
  const clean =
    exposures.length === 2 &&
    exposures.every((s) => {
      const e = s.exercises.find((x) => x.exerciseId === entry.exerciseId)!;
      return (
        s.readiness === 'good' &&
        s.difficulty < 9 &&
        !s.discomfort.trim() &&
        e.sets.length >= e.prescription.sets &&
        e.sets.every(
          (set) =>
            set.completed &&
            set.reps > 0 &&
            set.weight >= 0 &&
            set.technique &&
            !set.pain &&
            set.rir >= 2,
        )
      );
    });
  if (!clean)
    return deny(
      'Primero registrá dos sesiones recientes de este ejercicio con todas sus series completas, buena técnica, RIR ≥2 y sin molestias.',
    );
  const p = proposedPrescription(method, original);
  const volume = calculateSessionVolume(recent);
  let minutes = 5 + reservedMinutes;
  for (const [i, e] of session.exercises.entries()) {
    const item = getExercise(e.exerciseId);
    const target = i === exerciseIndex ? p : { ...e.prescription, sets: e.sets.length };
    item.primary.forEach((m) => {
      volume[m] += target.sets;
    });
    item.secondary
      .filter((m) => !item.primary.includes(m))
      .forEach((m) => {
        volume[m] += target.sets * 0.5;
      });
    minutes += methodMinutes(target);
  }
  const over = MUSCLES.filter((m) => volume[m] > VOLUME_CAPS[profile.level]);
  if (over.length)
    return deny(
      `El método superaría el presupuesto de siete días para ${over.map((m) => MUSCLE_LABELS[m]).join(', ')}. Se reserva también todo el trabajo pendiente.`,
    );
  if (minutes > profile.minutes + 1e-9)
    return deny(
      'El método excedería la duración disponible, incluida la caminata reservada. Conservá las series previstas o revisá el tiempo en tu perfil antes de una nueva sesión.',
    );
  return {
    allowed: true,
    reason:
      'Podés probarlo en este ejercicio. Reemplaza sus series; revisá las metas y elegí una carga cómoda, sin obligación de completar el bloque.',
  };
}

export function applyTrainingMethod(
  method: TrainingMethod,
  session: Session,
  exerciseIndex: number,
  profile: Profile,
  history: Session[],
  now = Date.now(),
  reservedMinutes = 0,
): Session {
  if (method === 'superset') throw new Error('Elegí la pareja desde el bloque de superseries.');
  const eligibility = methodAvailability(
    method,
    session,
    exerciseIndex,
    profile,
    history,
    now,
    reservedMinutes,
  );
  if (!eligibility.allowed) throw new Error(eligibility.reason);
  const entry = session.exercises[exerciseIndex];
  const original = entry.basePrescription ?? entry.prescription;
  const prescription = proposedPrescription(method, original);
  return {
    ...session,
    restEndsAt: undefined,
    exercises: session.exercises.map((e, i) =>
      i !== exerciseIndex
        ? e
        : {
            ...e,
            prescription,
            basePrescription:
              method === 'standard' ? undefined : { ...original, method: 'standard' },
            sets: Array.from({ length: prescription.sets }, () => ({
              id: crypto.randomUUID(),
              weight: 0,
              reps: 0,
              rir: prescription.rir,
              completed: false,
              technique: false,
              pain: false,
            })),
          },
    ),
  };
}
