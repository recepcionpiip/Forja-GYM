export const MUSCLES = [
  'pecho',
  'dorsales',
  'espalda-alta',
  'hombros',
  'biceps',
  'triceps',
  'antebrazos',
  'trapecios',
  'cuadriceps',
  'femorales',
  'gluteos',
  'gemelos',
  'abdominales',
  'lumbar',
] as const;
export type Muscle = (typeof MUSCLES)[number];
export const MUSCLE_LABELS: Record<Muscle, string> = {
  pecho: 'Pecho',
  dorsales: 'Dorsales',
  'espalda-alta': 'Espalda alta',
  hombros: 'Hombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  antebrazos: 'Antebrazos',
  trapecios: 'Trapecios',
  cuadriceps: 'Cuádriceps',
  femorales: 'Femorales',
  gluteos: 'Glúteos',
  gemelos: 'Gemelos',
  abdominales: 'Abdominales',
  lumbar: 'Lumbar',
};
export const EQUIPMENT = [
  'bodyweight',
  'dumbbells',
  'barbell',
  'bench',
  'cable',
  'machine',
  'bands',
  'pullup',
] as const;
export type Equipment = (typeof EQUIPMENT)[number];
export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  bodyweight: 'Peso corporal',
  dumbbells: 'Mancuernas',
  barbell: 'Barra y discos',
  bench: 'Banco',
  cable: 'Poleas',
  machine: 'Máquinas',
  bands: 'Bandas',
  pullup: 'Barra de dominadas',
};
export const GOALS = [
  'muscle',
  'fat-loss',
  'recomposition',
  'strength',
  'endurance',
  'health',
] as const;
export type Goal = (typeof GOALS)[number];
export const GOAL_LABELS: Record<Goal, string> = {
  muscle: 'Aumentar masa muscular',
  'fat-loss': 'Perder grasa corporal',
  recomposition: 'Recomposición corporal',
  strength: 'Ganar fuerza',
  endurance: 'Mejorar resistencia',
  health: 'Condición física general',
};
export type Level = 'beginner' | 'intermediate' | 'advanced';
export type Pattern =
  | 'squat'
  | 'hinge'
  | 'horizontal-push'
  | 'vertical-push'
  | 'horizontal-pull'
  | 'vertical-pull'
  | 'knee-flexion'
  | 'knee-extension'
  | 'chest-adduction'
  | 'calf'
  | 'core'
  | 'curl'
  | 'extension'
  | 'lateral'
  | 'carry'
  | 'hip-extension'
  | 'rear-delt'
  | 'shrug'
  | 'wrist';
export type Limitation = 'knee' | 'back' | 'shoulder' | 'wrist' | 'hip';
export interface Profile {
  id: string;
  name: string;
  age: number;
  sex?: string;
  height: number;
  initialWeight: number;
  currentWeight: number;
  targetWeight?: number;
  level: Level;
  days: number;
  minutes: number;
  goal: Goal;
  secondaryGoal?: Goal;
  equipment: Equipment[];
  limitations: Limitation[];
  limitationNotes: string;
  professionalClearance: boolean;
  priorities: Muscle[];
  preferredSplit: 'auto' | 'full-body' | 'upper-lower' | 'ppl' | 'hybrid' | 'body-part';
  updatedAt: string;
}
export interface Exercise {
  id: string;
  name: string;
  englishName: string;
  primary: Muscle[];
  secondary: Muscle[];
  pattern: Pattern;
  equipment: Equipment[];
  difficulty: Level;
  instructions: string[];
  mistakes: string[];
  alternatives: string[];
  safety: string;
  contraindications: Limitation[];
  unit: 'reps' | 'seconds';
  media?: { url: string; license: string; attribution: string };
}
export type TrainingMethod = 'standard' | 'ladder' | 'bilbo' | 'tempo' | 'superset';
export interface Prescription {
  exerciseId: string;
  sets: number;
  repsMin: number;
  repsMax: number;
  rir: number;
  restSeconds: number;
  method?: TrainingMethod;
  methodVersion?: 1;
  supersetPartnerId?: string;
  reduced?: boolean;
}
export interface PlanDay {
  id: string;
  name: string;
  kind: 'strength' | 'recovery';
  weekday: number;
  exercises: Prescription[];
  estimatedMinutes: number;
  note: string;
  walk?: {
    minutes: number;
    intensity: 'easy';
    note: string;
  };
  emphasis?: 'adaptation' | 'strong' | 'light' | 'recovery';
  focus?: {
    name: string;
    muscles: Muscle[];
    targetExercises: number;
    exerciseIds: string[];
    note?: string;
  }[];
}
export interface Plan {
  id: string;
  createdAt: string;
  profileSnapshot: Profile;
  name: string;
  split: string;
  days: PlanDay[];
  warnings: string[];
  rationale: string[];
  reviewAt: string;
  deload: boolean;
  walkingVersion?: 1;
}
export interface LoggedSet {
  id: string;
  weight: number;
  reps: number;
  rir: number;
  completed: boolean;
  technique: boolean;
  pain: boolean;
}
export interface SessionExercise {
  exerciseId: string;
  exerciseName: string;
  prescription: Prescription;
  /** Original traditional prescription, preserved while a special method is active. */
  basePrescription?: Prescription;
  sets: LoggedSet[];
}
export interface Session {
  id: string;
  planId: string;
  dayId: string;
  name: string;
  startedAt: string;
  finishedAt?: string;
  status: 'active' | 'paused' | 'finished';
  exercises: SessionExercise[];
  elapsedSeconds: number;
  runningSince?: number;
  lastActivityAt?: number;
  idlePausedAt?: number;
  restEndsAt?: number;
  difficulty: number;
  discomfort: string;
  readiness: 'good' | 'tired' | 'poor';
  recoveryOverride?: boolean;
  recoveryMode?: 'reduced' | 'full';
  priorDiscomfortReviewed?: boolean;
}
export interface Measurement {
  id: string;
  date: string;
  weight?: number;
  waist?: number;
  chest?: number;
  hips?: number;
  arm?: number;
  thigh?: number;
  photo?: string;
}
export interface CardioLog {
  id: string;
  date: string;
  type: 'walk' | 'incline' | 'bike' | 'elliptical' | 'moderate' | 'intervals';
  minutes: number;
  intensity: 'easy' | 'moderate' | 'hard';
  planId?: string;
  dayId?: string;
}
export interface AppData {
  schemaVersion: 1;
  profile: Profile | null;
  plans: Plan[];
  activePlanId: string | null;
  nextWorkout?: { planId: string; dayId: string };
  sessions: Session[];
  draft: Session | null;
  measurements: Measurement[];
  cardio: CardioLog[];
  updatedAt: string;
}
export interface Progression {
  action: 'learn' | 'maintain' | 'increase' | 'reduce';
  suggestedWeight?: number;
  reason: string;
}
export type Volume = Record<Muscle, number>;
