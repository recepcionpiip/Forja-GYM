import { describe, expect, it } from 'vitest';
import { protocolFixture } from '../test-fixtures/protocols';
import { parseBackup, serializeBackup } from '../data/repository';
import {
  correctSessionTiming,
  finishSession,
  localDateTime,
  needsTimingReview,
} from './session-timing';

const NOW = new Date(2026, 11, 11, 12, 0).getTime();
const minute = 60000;
function draft(age = 900) {
  const session = protocolFixture(NOW).draft!;
  session.startedAt = new Date(NOW - age * minute).toISOString();
  session.runningSince = NOW - age * minute;
  session.exercises[0].sets[0] = {
    ...session.exercises[0].sets[0],
    completed: true,
    weight: 24.5,
    reps: 10,
    technique: true,
  };
  return session;
}
describe('tiempo real y sesiones olvidadas', () => {
  it('no guarda 900 minutos sin revisión y conserva el borrador', () => {
    const session = draft(),
      before = structuredClone(session);
    expect(needsTimingReview(session, NOW)).toBe(true);
    expect(() => finishSession(session, undefined, NOW)).toThrow('Revisá la duración');
    expect(session).toEqual(before);
  });
  it('corrige el fin de ayer y 60 minutos sin cambiar registros ni inicio', () => {
    const session = draft();
    const finishedAt = new Date(NOW - 840 * minute).toISOString();
    const result = finishSession(session, { minutes: 60, finishedAt }, NOW);
    expect(result).toMatchObject({
      status: 'finished',
      finishedAt,
      elapsedSeconds: 3600,
      startedAt: session.startedAt,
      exercises: session.exercises,
    });
    expect(result.runningSince).toBeUndefined();
    expect(result.restEndsAt).toBeUndefined();
    expect(session.status).toBe('active');
  });
  it('exige revisión al día siguiente aunque estuviera pausada', () => {
    const session = {
      ...draft(1440),
      status: 'paused' as const,
      elapsedSeconds: 3600,
      runningSince: undefined,
    };
    expect(needsTimingReview(session, NOW)).toBe(true);
  });
  it('conserva el cronómetro normal y excluye pausas', () => {
    const active = { ...draft(60), elapsedSeconds: 1200, runningSince: NOW - 10 * minute };
    expect(finishSession(active, undefined, NOW).elapsedSeconds).toBe(1800);
    expect(
      finishSession({ ...active, status: 'paused', runningSince: undefined }, undefined, NOW)
        .elapsedSeconds,
    ).toBe(1200);
  });
  it('permite confirmar explícitamente una sesión larga real', () => {
    expect(
      finishSession(draft(240), { minutes: 240, finishedAt: new Date(NOW).toISOString() }, NOW)
        .elapsedSeconds,
    ).toBe(14400);
  });
  it.each([-1, 0, NaN, Infinity, 10081])('rechaza duración inválida %s', (minutes) => {
    expect(() =>
      correctSessionTiming(draft(), { minutes, finishedAt: new Date(NOW).toISOString() }, NOW),
    ).toThrow();
  });
  it.each([
    'invalid',
    new Date(NOW + minute).toISOString(),
    new Date(NOW - 1000 * minute).toISOString(),
  ])('rechaza fecha inválida %s', (finishedAt) => {
    expect(() => correctSessionTiming(draft(), { minutes: 60, finishedAt }, NOW)).toThrow(
      'El fin debe',
    );
  });
  it('no admite minutos que superen el intervalo elegido', () => {
    expect(() =>
      correctSessionTiming(draft(), { minutes: 901, finishedAt: new Date(NOW).toISOString() }, NOW),
    ).toThrow('debe caber');
  });
  it('corrige sesión terminada y sobrevive a exportación e importación antiguas', () => {
    const data = protocolFixture(NOW);
    const original = {
      ...draft(),
      status: 'finished' as const,
      finishedAt: new Date(NOW).toISOString(),
      elapsedSeconds: 54000,
      runningSince: undefined,
    };
    const corrected = correctSessionTiming(
      original,
      { minutes: 60, finishedAt: new Date(NOW - 840 * minute).toISOString() },
      NOW,
    );
    data.draft = null;
    data.sessions = [corrected];
    expect(parseBackup(serializeBackup(data)).sessions).toEqual([corrected]);
    expect(original.elapsedSeconds).toBe(54000);
    expect(() => finishSession(original, undefined, NOW)).toThrow('ya está finalizada');
  });
  it('mantiene la fecha local en datetime-local', () => {
    const value = localDateTime(new Date(2026, 11, 11, 9, 15, 30).toISOString());
    expect(value).toBe('2026-12-11T09:15:30');
  });
  it('no crea una sesión sin series realizadas', () => {
    expect(() => finishSession(protocolFixture(NOW).draft!, undefined, NOW)).toThrow(
      'al menos una serie',
    );
  });
});
