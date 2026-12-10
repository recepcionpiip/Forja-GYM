// Synthetic profiles and history exclusively for automated tests.
import { emptyData } from '../data/repository';
import { generatePlan } from '../domain/engine';
import { EQUIPMENT, type Plan, type Session } from '../domain/types';
import { protocolFixture } from './protocols';

export function finishedDay(plan: Plan, index: number, finishedAt: string): Session {
  const day = plan.days.filter((d) => d.kind === 'strength')[index];
  return {
    id: crypto.randomUUID(),
    planId: plan.id,
    dayId: day.id,
    name: day.name,
    startedAt: new Date(Date.parse(finishedAt) - 1800000).toISOString(),
    finishedAt,
    status: 'finished',
    elapsedSeconds: 1800,
    difficulty: 5,
    discomfort: '',
    readiness: 'good',
    exercises: day.exercises.map((p) => ({
      exerciseId: p.exerciseId,
      exerciseName: p.exerciseId,
      prescription: { ...p },
      sets: Array.from({ length: p.sets }, () => ({
        id: crypto.randomUUID(),
        weight: 10,
        reps: p.repsMin,
        rir: 3,
        completed: true,
        technique: true,
        pain: false,
      })),
    })),
  };
}

export function continuationFixture(withHistory = true) {
  const data = emptyData();
  data.profile = {
    ...protocolFixture().profile!,
    level: 'advanced',
    days: 5,
    minutes: 90,
    preferredSplit: 'body-part',
    equipment: [...EQUIPMENT],
  };
  const plan = generatePlan(data.profile, []);
  data.plans = [plan];
  data.activePlanId = plan.id;
  if (withHistory)
    data.sessions = [finishedDay(plan, 1, new Date(Date.now() - 86400000).toISOString())];
  return data;
}
