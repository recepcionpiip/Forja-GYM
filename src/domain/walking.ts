import type { PlanDay, Profile, Session } from './types';

export interface WalkingAllocation {
  walk?: NonNullable<PlanDay['walk']>;
  estimatedMinutes: number;
  warning?: string;
}

/**
 * A conservative product default, not an individualized aerobic prescription.
 * Walking only uses time left after strength: it never displaces a focus block.
 */
export function allocateWalk(
  profile: Profile,
  day: Pick<PlanDay, 'kind' | 'emphasis'>,
  strengthMinutes: number,
  readiness: Session['readiness'] = 'good',
  deload = false,
): WalkingAllocation {
  if (!Number.isFinite(strengthMinutes) || strengthMinutes < 0)
    throw new Error('La duración de fuerza no es válida para reservar la caminata.');
  const baseMinutes = day.kind === 'strength' ? Math.ceil(strengthMinutes) : 0;
  if (!Number.isFinite(profile.minutes) || baseMinutes > profile.minutes)
    throw new Error('La sesión de fuerza excede el tiempo disponible.');
  if (readiness === 'poor')
    return {
      estimatedMinutes: baseMinutes,
      warning:
        'No se programa caminata ante dolor, malestar o recuperación muy baja. Priorizá descanso y orientación profesional según cómo te sientas.',
    };
  if (profile.limitations.some((limitation) => ['knee', 'hip', 'back'].includes(limitation)))
    return {
      estimatedMinutes: baseMinutes,
      warning:
        'La limitación de rodilla, cadera o espalda requiere orientación individual antes de programar caminata; no se indica como rehabilitación.',
    };
  const goals = [profile.goal, profile.secondaryGoal];
  const longer = goals.some(
    (goal) => goal && ['fat-loss', 'recomposition', 'endurance', 'health'].includes(goal),
  );
  const light = day.kind === 'recovery' || day.emphasis === 'light';
  const target = light && longer && !deload && readiness !== 'tired' ? 15 : 10;
  const remaining = Math.floor(profile.minutes - baseMinutes);
  if (remaining < 5)
    return {
      estimatedMinutes: baseMinutes,
      warning:
        'Quedan ' +
        remaining +
        ' min dentro de tu duración. No se reservó caminata: se necesitan al menos 5 min y no se desplaza la fuerza ni se añade tiempo fuera del perfil.',
    };
  const minutes = Math.min(target, remaining);
  return {
    walk: {
      minutes,
      intensity: 'easy',
      note:
        'Caminata suave en terreno cómodo, a un ritmo que permita conversar. ' +
        (day.kind === 'strength' ? 'Realizala después de la fuerza y del abdomen previsto. ' : '') +
        (minutes < target
          ? 'Se ajustó a ' + minutes + ' min para respetar tu tiempo disponible. '
          : '') +
        'Es opcional: detenete ante dolor, mareos o malestar. Marcala sólo después de realizarla.',
    },
    estimatedMinutes: baseMinutes + minutes,
  };
}
