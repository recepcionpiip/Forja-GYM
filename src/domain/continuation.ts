import { completedSets } from './metrics';
import type { AppData, PlanDay, Session } from './types';

/** Reconstruct the cycle from actual history; never fabricate missed sessions. */
export function trainingContinuation(data: AppData) {
  const plan = data.plans.find((p) => p.id === data.activePlanId);
  const strength = plan?.days.filter((day) => day.kind === 'strength') ?? [];
  const last = data.sessions.reduce<Session | undefined>((latest, session) => {
    const day = data.plans
      .find((p) => p.id === session.planId)
      ?.days.find((d) => d.id === session.dayId);
    if (
      session.status !== 'finished' ||
      !Number.isFinite(Date.parse(session.finishedAt ?? '')) ||
      completedSets([session]) === 0 ||
      day?.kind === 'recovery'
    )
      return latest;
    return !latest || Date.parse(session.finishedAt!) >= Date.parse(latest.finishedAt!)
      ? session
      : latest;
  }, undefined);
  let next: PlanDay | undefined;
  if (strength.length && !last) next = strength[0];
  else if (plan && strength.length && last) {
    const previous = data.plans.find((p) => p.id === last.planId);
    const previousDays = previous?.days.filter((day) => day.kind === 'strength') ?? [];
    const index = previousDays.findIndex((day) => day.id === last.dayId);
    const equivalent =
      previous?.split === plan.split &&
      previousDays.length === strength.length &&
      previousDays.every((day, i) => day.name === strength[i].name);
    if (index >= 0 && (last.planId === plan.id || equivalent))
      next = strength[(index + 1) % strength.length];
  }
  const suggested = next;
  const chosen =
    plan && data.nextWorkout?.planId === plan.id
      ? strength.find((day) => day.id === data.nextWorkout?.dayId)
      : undefined;
  next = chosen ?? suggested;
  return {
    plan,
    suggested,
    chosen,
    strength,
    last,
    next,
    needsChoice: strength.length > 0 && Boolean(last) && !next,
  };
}
