// Synthetic data exclusively for automated tests; never included in production UI.
import type { AppData, Profile, Session, SessionExercise } from '../domain/types';
export function protocolFixture(now = Date.now()): AppData {
  const iso = (days: number) => new Date(now - days * 86400000).toISOString();
  const profile: Profile = {
    id: 'protocol-test',
    name: 'Persona ficticia',
    age: 30,
    height: 175,
    initialWeight: 75,
    currentWeight: 75,
    level: 'intermediate',
    days: 3,
    minutes: 60,
    goal: 'muscle',
    equipment: ['machine', 'bodyweight'],
    limitations: [],
    limitationNotes: '',
    professionalClearance: false,
    priorities: [],
    preferredSplit: 'auto',
    updatedAt: iso(0),
  };
  const entries: SessionExercise[] = ['chest-press', 'machine-row'].map((id) => ({
    exerciseId: id,
    exerciseName: id === 'chest-press' ? 'Press de pecho en máquina' : 'Remo en máquina con apoyo',
    prescription: { exerciseId: id, sets: 3, repsMin: 8, repsMax: 12, rir: 2, restSeconds: 90 },
    sets: Array.from({ length: 3 }, (_, i) => ({
      id: `${id}-${i}`,
      weight: 0,
      reps: 0,
      rir: 2,
      completed: false,
      technique: false,
      pain: false,
    })),
  }));
  const draft: Session = {
    id: 'draft-test',
    planId: 'plan-test',
    dayId: 'day-test',
    name: 'Sesión ficticia de protocolos',
    startedAt: iso(0),
    status: 'active',
    exercises: entries,
    elapsedSeconds: 0,
    runningSince: now,
    difficulty: 0,
    discomfort: '',
    readiness: 'good',
  };
  return {
    schemaVersion: 1,
    profile,
    activePlanId: 'plan-test',
    plans: [
      {
        id: 'plan-test',
        createdAt: iso(15),
        profileSnapshot: { ...profile },
        name: 'Plan de prueba',
        split: 'Prueba',
        warnings: [],
        rationale: [],
        reviewAt: iso(-30),
        deload: false,
        walkingVersion: 1,
        days: [
          {
            id: 'day-test',
            name: draft.name,
            kind: 'strength',
            weekday: 0,
            exercises: entries.map((e) => ({ ...e.prescription })),
            estimatedMinutes: 35,
            note: 'Datos ficticios',
            walk: { minutes: 10, intensity: 'easy', note: 'Caminata de prueba' },
          },
        ],
      },
    ],
    draft,
    sessions: [8, 10].map((day) => ({
      ...structuredClone(draft),
      id: `history-${day}`,
      status: 'finished',
      startedAt: iso(day + 1 / 24),
      finishedAt: iso(day),
      runningSince: undefined,
      difficulty: 6,
      elapsedSeconds: 1200,
      exercises: entries.map((e) => ({
        ...structuredClone(e),
        sets: e.sets.map((s) => ({ ...s, weight: 20, reps: 12, completed: true, technique: true })),
      })),
    })),
    cardio: [],
    measurements: [],
    updatedAt: iso(0),
  };
}
