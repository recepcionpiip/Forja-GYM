import { getExercise } from './exercises';
import {
  MUSCLES,
  type Limitation,
  type Muscle,
  type PlanDay,
  type Profile,
  type Session,
} from './types';

export interface Stretch {
  id: string;
  name: string;
  targets: Muscle[];
  sides: 1 | 2;
  positions: 1 | 2;
  contraindications: Limitation[];
  instructions: string[];
  caution: string;
}

/** Separate from strength exercises: no load, RIR, sets, or volume contribution. */
export const stretches: Stretch[] = [
  {
    id: 'quad-stretch',
    name: 'Cuádriceps con apoyo',
    targets: ['cuadriceps'],
    sides: 2,
    positions: 1,
    contraindications: ['knee', 'hip', 'back'],
    instructions: [
      'De pie, apoyá una mano en una superficie firme.',
      'Sujetá el tobillo del mismo lado y acercá el talón al glúteo sin arquearte.',
      'Mantené las rodillas próximas y soltá despacio antes de cambiar de pierna.',
    ],
    caution: 'No tires de la rodilla ni fuerces el talón a tocar el glúteo.',
  },
  {
    id: 'hamstring-stretch',
    name: 'Femorales sentado',
    targets: ['femorales'],
    sides: 2,
    positions: 1,
    contraindications: ['hip', 'back', 'knee'],
    instructions: [
      'Sentate en el borde de una silla firme, sin ruedas.',
      'Extendé una pierna con el talón apoyado; incliná un poco el torso desde la cadera.',
      'Apoyá las manos en los muslos y conservá la espalda larga. Repetí del otro lado.',
    ],
    caution: 'No hace falta alcanzar el pie. Evitá redondear la espalda o bloquear la rodilla.',
  },
  {
    id: 'calf-stretch',
    name: 'Gemelos contra la pared',
    targets: ['gemelos'],
    sides: 2,
    positions: 1,
    contraindications: ['knee', 'wrist', 'shoulder'],
    instructions: [
      'Apoyá las manos en una pared firme y llevá una pierna atrás.',
      'Flexioná suavemente la rodilla delantera; el talón trasero sigue en el suelo.',
      'Mantené el pie trasero hacia adelante y cambiá de pierna sin rebotes.',
    ],
    caution: 'Reducí la distancia a la pared si el talón se levanta o aparece dolor.',
  },
  {
    id: 'glute-stretch',
    name: 'Glúteos en figura cuatro',
    targets: ['gluteos'],
    sides: 2,
    positions: 1,
    contraindications: ['hip', 'knee', 'back'],
    instructions: [
      'Acostate y apoyá un tobillo sobre el muslo contrario, por encima de la rodilla.',
      'Sujetá por detrás el muslo de apoyo y acercalo suavemente al torso.',
      'Conservá cabeza y espalda apoyadas; soltá y repetí del otro lado.',
    ],
    caution:
      'No empujes la rodilla hacia abajo ni tires de ella. Omití la postura si molesta la cadera.',
  },
  {
    id: 'chest-stretch',
    name: 'Pecho en marco de puerta',
    targets: ['pecho'],
    sides: 2,
    positions: 1,
    contraindications: ['shoulder', 'back'],
    instructions: [
      'Apoyá un antebrazo en un marco firme, con el codo algo por debajo del hombro.',
      'Adelantá un pie y girá apenas el torso alejándolo del brazo apoyado.',
      'Buscá una tensión suave en el pecho, soltá y cambiá de lado.',
    ],
    caution: 'No fuerces el hombro hacia atrás ni uses el marco para tirar del brazo.',
  },
  {
    id: 'lat-stretch',
    name: 'Dorsales y espalda en el suelo',
    targets: ['dorsales', 'espalda-alta', 'lumbar'],
    sides: 1,
    positions: 1,
    contraindications: ['knee', 'hip', 'back', 'shoulder', 'wrist'],
    instructions: [
      'Arrodillate sobre una colchoneta y separá un poco las rodillas.',
      'Acercá la cadera a los talones sólo hasta donde sea cómodo y llevá las manos al frente.',
      'Dejá el cuello alineado y respirá sin forzar el descenso del pecho.',
    ],
    caution:
      'No es un tratamiento para dolor de espalda. Omitilo si comprimís rodillas, cadera u hombros.',
  },
  {
    id: 'shoulder-stretch',
    name: 'Hombro con brazo cruzado',
    targets: ['hombros'],
    sides: 2,
    positions: 1,
    contraindications: ['shoulder'],
    instructions: [
      'Llevá un brazo por delante del pecho, algo por debajo de los hombros.',
      'Sostenelo con la otra mano por encima del codo, sin presionar la articulación.',
      'Mantené el hombro bajo; soltá despacio y repetí con el otro brazo.',
    ],
    caution: 'La presión es mínima. No continúes si sentís un pinchazo en el hombro.',
  },
  {
    id: 'triceps-stretch',
    name: 'Tríceps sobre la cabeza',
    targets: ['triceps'],
    sides: 2,
    positions: 1,
    contraindications: ['shoulder', 'back'],
    instructions: [
      'Elevá un brazo y doblá el codo dejando la mano detrás de la cabeza.',
      'Apoyá la otra mano cerca del codo sólo para acompañar, sin tirar.',
      'Conservá las costillas relajadas y repetí con el otro brazo.',
    ],
    caution: 'No arquees la espalda ni empujes el codo hacia abajo para ganar recorrido.',
  },
  {
    id: 'biceps-stretch',
    name: 'Bíceps sentado con apoyo',
    targets: ['biceps'],
    sides: 1,
    positions: 1,
    contraindications: ['shoulder', 'wrist', 'back'],
    instructions: [
      'Sentate con rodillas flexionadas y pies apoyados.',
      'Apoyá las palmas detrás del cuerpo, a una distancia cómoda, sin bloquear los codos.',
      'Deslizá apenas la cadera hacia adelante hasta sentir tensión suave en la parte anterior de los brazos.',
    ],
    caution:
      'No descargues el peso de golpe sobre manos u hombros. Reducí el recorrido ante tensión excesiva.',
  },
  {
    id: 'forearm-stretch',
    name: 'Antebrazos y muñecas',
    targets: ['antebrazos'],
    sides: 2,
    positions: 2,
    contraindications: ['wrist', 'shoulder'],
    instructions: [
      'Extendé un brazo al frente, sin bloquear el codo, con la palma hacia arriba.',
      'Con la otra mano acompañá suavemente los dedos hacia abajo para abrir la palma.',
      'Después girá la palma hacia abajo y acompañá la mano hacia abajo. Repetí ambas posiciones con el otro brazo.',
    ],
    caution:
      'No tires de un dedo aislado. Cada posición debe sentirse suave, sin dolor ni hormigueo.',
  },
  {
    id: 'upper-back-stretch',
    name: 'Espalda alta con brazos al frente',
    targets: ['espalda-alta', 'trapecios'],
    sides: 1,
    positions: 1,
    contraindications: ['shoulder', 'back', 'wrist'],
    instructions: [
      'De pie, juntá las manos delante del pecho con los codos relajados.',
      'Alejá un poco las manos, dejando que los omóplatos se separen suavemente.',
      'Mantené el cuello largo y el tronco estable; no busques una gran curvatura.',
    ],
    caution: 'Evitá bajar la cabeza a la fuerza o tirar de los hombros con dolor.',
  },
  {
    id: 'abdominal-stretch',
    name: 'Abdomen con apoyo en antebrazos',
    targets: ['abdominales'],
    sides: 1,
    positions: 1,
    contraindications: ['back', 'hip', 'shoulder'],
    instructions: [
      'Acostate boca abajo y apoyá los antebrazos delante del cuerpo.',
      'Elevá suavemente el pecho, conservando pelvis y piernas apoyadas.',
      'Respirá y mantené un recorrido pequeño; bajá con control al terminar.',
    ],
    caution:
      'Omitilo si comprime la cintura, aparece dolor lumbar o no es cómodo acostarte boca abajo. No fuerces la extensión.',
  },
];

export interface StretchSelection {
  targets: Muscle[];
  items: Stretch[];
  uncovered: Muscle[];
  reason?: string;
}

export function stretchDuration(items: Stretch[]) {
  const holds = items.reduce((sum, item) => sum + item.sides * item.positions, 0);
  return { minSeconds: holds * 20 + items.length * 10, maxSeconds: holds * 30 + items.length * 10 };
}

export function selectStretches(exerciseIds: string[], profile: Profile): StretchSelection {
  const targetSet = new Set(exerciseIds.flatMap((id) => getExercise(id).primary));
  const targets = MUSCLES.filter((m) => targetSet.has(m));
  const empty = { targets, items: [], uncovered: targets };
  if (profile.age < 18)
    return { ...empty, reason: 'Las sugerencias automáticas están disponibles sólo para adultos.' };
  if (profile.limitationNotes.trim() && !profile.professionalClearance)
    return {
      ...empty,
      reason:
        'Hay limitaciones pendientes de evaluar. Consultá qué estiramientos son adecuados antes de hacerlos.',
    };
  const candidates = stretches.filter(
    (item) => !item.contraindications.some((tag) => profile.limitations.includes(tag)),
  );
  const remaining = new Set(targets);
  const items: Stretch[] = [];
  while (remaining.size) {
    const best = candidates
      .filter((item) => !items.includes(item))
      .map((item) => ({ item, coverage: item.targets.filter((m) => remaining.has(m)).length }))
      .sort((a, b) => b.coverage - a.coverage)[0];
    if (!best?.coverage) break;
    items.push(best.item);
    best.item.targets.forEach((m) => remaining.delete(m));
  }
  return { targets, items, uncovered: targets.filter((m) => remaining.has(m)) };
}

export function dayStretches(day: PlanDay, profile: Profile): StretchSelection {
  if (day.kind !== 'strength')
    return {
      targets: [],
      items: [],
      uncovered: [],
      reason:
        'Este día no tiene fuerza programada. No se asignan estiramientos por músculos no entrenados.',
    };
  return selectStretches(
    day.exercises.map((e) => e.exerciseId),
    profile,
  );
}

export function sessionStretches(session: Session, profile: Profile): StretchSelection {
  if (session.discomfort.trim() || session.exercises.some((e) => e.sets.some((s) => s.pain)))
    return {
      targets: [],
      items: [],
      uncovered: [],
      reason:
        'Registraste molestias. No intentes resolverlas forzando un estiramiento; detenete y consultá si el dolor es repentino, articular o persiste.',
    };
  const ids = session.exercises
    .filter((e) =>
      e.sets.some(
        (s) =>
          s.completed &&
          s.reps > 0 &&
          Number.isFinite(s.reps) &&
          s.weight >= 0 &&
          Number.isFinite(s.weight),
      ),
    )
    .map((e) => e.exerciseId);
  if (!ids.length)
    return {
      targets: [],
      items: [],
      uncovered: [],
      reason: 'Al completar series aparecerán las guías de los músculos que trabajaste.',
    };
  return selectStretches(ids, profile);
}
