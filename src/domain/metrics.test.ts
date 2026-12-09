import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  completedSets,
  formatDate,
  inPeriod,
  localDate,
  sessionSeconds,
  startOfWeek,
  tonnage,
} from './metrics';
import type { LoggedSet, Session, SessionExercise } from './types';

const originalTimezone = process.env.TZ;
beforeAll(() => {
  process.env.TZ = 'America/Argentina/Buenos_Aires';
});
afterAll(() => {
  if (originalTimezone === undefined) delete process.env.TZ;
  else process.env.TZ = originalTimezone;
});
const set = (overrides: Partial<LoggedSet> = {}): LoggedSet => ({
  id: 'set',
  weight: 20,
  reps: 10,
  rir: 2,
  completed: true,
  technique: true,
  pain: false,
  ...overrides,
});
const exercise = (exerciseId = 'dumbbell-bench', sets: LoggedSet[] = [set()]): SessionExercise => ({
  exerciseId,
  exerciseName: exerciseId,
  prescription: { exerciseId, sets: sets.length, repsMin: 8, repsMax: 12, rir: 2, restSeconds: 90 },
  sets,
});
const session = (overrides: Partial<Session> = {}): Session => ({
  id: 'session',
  planId: 'plan',
  dayId: 'day',
  name: 'Sesión',
  startedAt: '2026-12-09T12:00:00.000Z',
  finishedAt: '2026-12-09T13:00:00.000Z',
  status: 'finished',
  exercises: [exercise()],
  elapsedSeconds: 1200,
  difficulty: 6,
  discomfort: '',
  readiness: 'good',
  ...overrides,
});

describe('Ventanas temporales en fecha local', () => {
  const now = new Date(2026, 11, 9, 15, 30);
  it('mantiene las fechas civiles locales sin convertir medianoche UTC en el día anterior', () => {
    expect(localDate(new Date(2026, 11, 9, 0, 1))).toBe('2026-12-09');
    expect(inPeriod('2026-12-03', 'week', now)).toBe(true);
    expect(formatDate('2026-12-09')).toContain('9');
  });
  it('interpreta marcas ISO con zona horaria en el día local correcto', () => {
    expect(localDate(new Date('2026-12-09T01:30:00Z'))).toBe('2026-12-08');
    expect(inPeriod('2026-12-03T02:59:59.999Z', 'week', now)).toBe(false);
    expect(inPeriod('2026-12-03T03:00:00.000Z', 'week', now)).toBe(true);
  });
  it('la semana móvil incluye exactamente siete fechas y excluye el mañana local', () => {
    expect(inPeriod('2026-12-02', 'week', now)).toBe(false);
    expect(inPeriod('2026-12-03', 'week', now)).toBe(true);
    expect(inPeriod('2026-12-09T23:59:59.999-03:00', 'week', now)).toBe(true);
    expect(inPeriod('2026-12-10T00:00:00-03:00', 'week', now)).toBe(false);
    expect(inPeriod('2026-12-10', 'week', now)).toBe(false);
  });
  it('el mes móvil cubre treinta fechas, incluyendo cruces de mes y año', () => {
    expect(inPeriod('2026-11-09', 'month', now)).toBe(false);
    expect(inPeriod('2026-11-10', 'month', now)).toBe(true);
    const january = new Date(2027, 0, 5, 8);
    expect(inPeriod('2026-12-06', 'month', january)).toBe(false);
    expect(inPeriod('2026-12-07', 'month', january)).toBe(true);
    expect(inPeriod('2027-01-05', 'month', january)).toBe(true);
  });
  it('un año cubre doce meses completos hasta el final de hoy, sin sumar un día adicional', () => {
    expect(inPeriod('2025-12-09', 'year', now)).toBe(false);
    expect(inPeriod('2025-12-10', 'year', now)).toBe(true);
    expect(inPeriod('2026-12-09', 'year', now)).toBe(true);
    expect(inPeriod('2026-12-10', 'year', now)).toBe(false);
  });
  it('mantiene el día bisiesto cuando pertenece al año móvil', () => {
    const leapDay = new Date(2024, 1, 29, 12);
    expect(inPeriod('2023-02-28', 'year', leapDay)).toBe(false);
    expect(inPeriod('2023-03-01', 'year', leapDay)).toBe(true);
    expect(inPeriod('2024-02-29', 'year', leapDay)).toBe(true);
    const nextFebruary = new Date(2025, 1, 28, 12);
    expect(inPeriod('2024-02-29', 'year', nextFebruary)).toBe(false);
    expect(inPeriod('2024-03-01', 'year', nextFebruary)).toBe(true);
  });
  it('rechaza fechas inexistentes o ilegibles', () => {
    expect(inPeriod('2026-02-30', 'year', now)).toBe(false);
    expect(inPeriod('sin fecha', 'year', now)).toBe(false);
    expect(inPeriod('', 'year', now)).toBe(false);
  });
  it('la semana de asistencia empieza el lunes y no modifica la fecha de entrada', () => {
    const sunday = new Date(2026, 11, 13, 23, 45);
    const start = startOfWeek(sunday);
    expect(localDate(start)).toBe('2026-12-07');
    expect(start.getHours()).toBe(0);
    expect(start.getMinutes()).toBe(0);
    expect(sunday.getHours()).toBe(23);
    expect(localDate(startOfWeek(new Date(2026, 11, 7, 15)))).toBe('2026-12-07');
  });
});

describe('Volumen de entrenamiento registrado', () => {
  it('cuenta sólo series completadas y permite una sesión finalizada parcialmente', () => {
    const data = [
      session({
        exercises: [exercise('dumbbell-bench', [set(), set({ id: 'pending', completed: false })])],
      }),
    ];
    expect(completedSets(data)).toBe(1);
    expect(tonnage(data)).toBe(200);
  });
  it('no incorpora borradores activos o en pausa al historial', () => {
    const data = [
      session(),
      session({ id: 'active', status: 'active' }),
      session({ id: 'paused', status: 'paused' }),
    ];
    expect(completedSets(data)).toBe(1);
    expect(tonnage(data)).toBe(200);
  });
  it('suma cargas y repeticiones reales por serie sin sustituir valores por la prescripción', () => {
    const data = [
      session({
        exercises: [
          exercise('dumbbell-bench', [
            set({ weight: 10, reps: 8 }),
            set({ weight: 12.5, reps: 11 }),
          ]),
          exercise('dumbbell-curl', [set({ weight: 5, reps: 12 })]),
        ],
      }),
    ];
    expect(completedSets(data)).toBe(3);
    expect(tonnage(data)).toBe(277.5);
  });
  it('los ejercicios por segundos suman series, pero nunca kg por segundos al tonelaje', () => {
    const data = [
      session({
        exercises: [
          exercise(),
          exercise('farmer-carry', [set({ weight: 30, reps: 40 })]),
          exercise('plank', [set({ weight: 5, reps: 30 })]),
        ],
      }),
    ];
    expect(completedSets(data)).toBe(3);
    expect(tonnage(data)).toBe(200);
  });
  it('el trabajo con peso corporal no inventa carga externa', () => {
    const data = [
      session({ exercises: [exercise('wall-pushup', [set({ weight: 0, reps: 15 })])] }),
    ];
    expect(completedSets(data)).toBe(1);
    expect(tonnage(data)).toBe(0);
  });
  it('no convierte registros inválidos en volumen útil', () => {
    const bad = [
      set({ reps: 0 }),
      set({ weight: -10 }),
      set({ weight: Number.NaN }),
      set({ reps: Number.POSITIVE_INFINITY }),
    ];
    expect(completedSets([session({ exercises: [exercise('dumbbell-bench', bad)] })])).toBe(0);
    expect(tonnage([session({ exercises: [exercise('dumbbell-bench', bad)] })])).toBe(0);
    expect(completedSets([])).toBe(0);
    expect(tonnage([])).toBe(0);
  });
});

describe('Duración sin pausas', () => {
  it('suma sólo el tramo activo desde la última reanudación', () => {
    expect(
      sessionSeconds(
        session({ status: 'active', elapsedSeconds: 120, runningSince: 10_000 }),
        25_500,
      ),
    ).toBe(135.5);
  });
  it('la pausa y la finalización congelan el tiempo acumulado', () => {
    for (const status of ['paused', 'finished'] as const)
      expect(
        sessionSeconds(session({ status, elapsedSeconds: 120, runningSince: 10_000 }), 3_600_000),
      ).toBe(120);
  });
  it('un reloj anterior al inicio no resta duración y un tramo ausente no inventa tiempo', () => {
    expect(
      sessionSeconds(
        session({ status: 'active', elapsedSeconds: 120, runningSince: 10_000 }),
        5_000,
      ),
    ).toBe(120);
    expect(
      sessionSeconds(
        session({ status: 'active', elapsedSeconds: 120, runningSince: undefined }),
        25_000,
      ),
    ).toBe(120);
  });
  it('acepta una marca de inicio numérica cero', () => {
    expect(
      sessionSeconds(session({ status: 'active', elapsedSeconds: 0, runningSince: 0 }), 10_000),
    ).toBe(10);
  });
});
