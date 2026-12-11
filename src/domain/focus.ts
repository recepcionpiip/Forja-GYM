import type { Muscle } from './types';

/** Product-level variety groups, not a claim that three exercises are physiologically necessary. */
export type FocusKey = Muscle | 'back';
export interface FocusDefinition {
  key: FocusKey;
  name: string;
  muscles: Muscle[];
  families: { name: string; ids: string[] }[];
}
const family = (name: string, ...ids: string[]) => ({ name, ids });
const press = family('Press', 'chest-press', 'dumbbell-bench', 'floor-press', 'band-chest-press');
const squat = family('Rodilla bilateral', 'leg-press', 'goblet-squat', 'body-squat');
const hinge = family(
  'Bisagra de cadera',
  'dumbbell-rdl',
  'barbell-rdl',
  'band-hinge',
  'body-hinge',
);
const hip = family('Extensión de cadera', 'glute-bridge', 'dumbbell-bridge', 'hip-thrust');
const row = family('Remo', 'cable-row', 'machine-row', 'dumbbell-row', 'band-row');
const pull = family('Tirón vertical', 'lat-pulldown', 'machine-pulldown', 'pullup');
const rear = family('Apertura posterior', 'reverse-fly', 'band-pull-apart');
const definitions: Record<FocusKey, FocusDefinition> = {
  pecho: {
    key: 'pecho',
    name: 'Pecho',
    muscles: ['pecho'],
    families: [
      press,
      family('Flexión en cadena cerrada', 'pushup', 'wall-pushup'),
      family('Aducción de hombro', 'pec-deck', 'cable-crossover'),
    ],
  },
  back: {
    key: 'back',
    name: 'Espalda',
    muscles: ['dorsales', 'espalda-alta'],
    families: [pull, row, rear],
  },
  dorsales: { key: 'dorsales', name: 'Dorsales', muscles: ['dorsales'], families: [pull, row] },
  'espalda-alta': {
    key: 'espalda-alta',
    name: 'Espalda alta',
    muscles: ['espalda-alta'],
    families: [row, rear],
  },
  biceps: {
    key: 'biceps',
    name: 'Bíceps',
    muscles: ['biceps'],
    families: [
      family('Curl supinado', 'dumbbell-curl', 'cable-curl', 'band-curl'),
      family('Curl neutro', 'hammer-curl'),
      family('Curl con brazo apoyado', 'machine-preacher-curl'),
    ],
  },
  triceps: {
    key: 'triceps',
    name: 'Tríceps',
    muscles: ['triceps'],
    families: [
      family('Extensión con brazo junto al torso', 'cable-triceps', 'band-triceps'),
      family('Extensión acostado', 'dumbbell-triceps'),
      family('Extensión sobre la cabeza', 'overhead-cable-triceps'),
    ],
  },
  cuadriceps: {
    key: 'cuadriceps',
    name: 'Cuádriceps',
    muscles: ['cuadriceps'],
    families: [
      squat,
      family('Rodilla unilateral', 'split-squat'),
      family('Extensión de rodilla', 'leg-extension'),
    ],
  },
  femorales: {
    key: 'femorales',
    name: 'Femorales',
    muscles: ['femorales'],
    families: [
      hinge,
      family('Flexión de rodilla acostado', 'lying-leg-curl', 'heel-walkout'),
      family('Flexión de rodilla sentado', 'seated-leg-curl'),
    ],
  },
  gluteos: { key: 'gluteos', name: 'Glúteos', muscles: ['gluteos'], families: [squat, hinge, hip] },
  hombros: {
    key: 'hombros',
    name: 'Hombros',
    muscles: ['hombros'],
    families: [
      family('Empuje vertical', 'dumbbell-overhead', 'machine-overhead', 'band-overhead'),
      family('Abducción lateral', 'lateral-raise', 'band-lateral', 'cable-lateral'),
      rear,
    ],
  },
  gemelos: {
    key: 'gemelos',
    name: 'Gemelos',
    muscles: ['gemelos'],
    families: [family('Elevación de talones', 'standing-calf', 'dumbbell-calf', 'machine-calf')],
  },
  abdominales: {
    key: 'abdominales',
    name: 'Abdominales',
    muscles: ['abdominales'],
    families: [
      family('Control de extensión', 'dead-bug', 'plank', 'hollow-hold-tuck'),
      family('Antirrotación', 'cable-core', 'plank-shoulder-taps'),
      family('Control cruzado', 'bird-dog'),
      family('Flexión controlada', 'crunch', 'reverse-crunch'),
      family('Flexión y rotación', 'bicycle-crunch'),
      family('Control lateral', 'heel-taps', 'side-plank-knees', 'side-plank'),
    ],
  },
  antebrazos: {
    key: 'antebrazos',
    name: 'Antebrazos',
    muscles: ['antebrazos'],
    families: [
      family('Flexión de muñeca', 'wrist-curl'),
      family('Extensión de muñeca', 'reverse-wrist'),
      family('Agarre sostenido', 'farmer-carry'),
    ],
  },
  trapecios: {
    key: 'trapecios',
    name: 'Trapecios',
    muscles: ['trapecios'],
    families: [
      family('Elevación escapular', 'dumbbell-shrug', 'band-shrug'),
      family('Transporte', 'farmer-carry'),
    ],
  },
  lumbar: {
    key: 'lumbar',
    name: 'Lumbar',
    muscles: ['lumbar'],
    families: [family('Control cruzado', 'bird-dog')],
  },
};
export function describeFocus(key: FocusKey): FocusDefinition {
  return definitions[key];
}
export function lookupFocus(muscles: readonly Muscle[]): FocusDefinition | undefined {
  return Object.values(definitions).find(
    (definition) =>
      definition.muscles.length === muscles.length &&
      definition.muscles.every((m) => muscles.includes(m)),
  );
}
export function focusFamily(exerciseId: string, key: FocusKey): string | undefined {
  return definitions[key].families.find((group) => group.ids.includes(exerciseId))?.name;
}
