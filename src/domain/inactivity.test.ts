import { describe, expect, it } from 'vitest';
import { protocolFixture } from '../test-fixtures/protocols';
import { parseBackup, serializeBackup } from '../data/repository';
import { finishSession } from './session-timing';
import {
  INACTIVITY_MS,
  reconcileInactivity,
  recordSessionActivity,
  resumeSession,
} from './inactivity';
const NOW = Date.parse('2026-12-11T15:00:00Z');
const draft = () => ({ ...protocolFixture(NOW).draft!, lastActivityAt: NOW, elapsedSeconds: 120 });
describe('pausa automática por inactividad', () => {
  it('finalizar justo al volver también reconcilia aunque el intervalo no haya ejecutado', () => {
    const s = draft();
    s.exercises[0].sets[0].completed = true;
    s.exercises[0].sets[0].reps = 10;
    expect(() => finishSession(s, undefined, NOW + 20 * 60000)).toThrow('Revisá');
  });
  it('mantiene actividad a 14:59 y pausa exactamente a 15:00', () => {
    const s = draft();
    expect(reconcileInactivity(s, NOW + INACTIVITY_MS - 1)).toBe(s);
    expect(reconcileInactivity(s, NOW + INACTIVITY_MS)).toMatchObject({
      status: 'paused',
      elapsedSeconds: 1020,
      idlePausedAt: NOW + INACTIVITY_MS,
      runningSince: undefined,
      restEndsAt: undefined,
    });
    expect(s.status).toBe('active');
  });
  it('al volver horas después sólo contabiliza hasta el vencimiento', () => {
    const s = draft();
    const paused = reconcileInactivity(s, NOW + 12 * 3600000);
    expect(paused.elapsedSeconds).toBe(1020);
    expect(paused.exercises).toEqual(s.exercises);
    expect(reconcileInactivity(paused, NOW + 24 * 3600000)).toBe(paused);
  });
  it('un registro reinicia el plazo, con datos y tiempo anteriores conservados', () => {
    const s = draft(),
      changed = structuredClone(s);
    changed.exercises[0].sets[0].weight = 25;
    const recorded = recordSessionActivity(s, changed, NOW + 10 * 60000);
    expect(recorded.lastActivityAt).toBe(NOW + 10 * 60000);
    expect(reconcileInactivity(recorded, NOW + 20 * 60000)).toBe(recorded);
    expect(reconcileInactivity(recorded, NOW + 25 * 60000).elapsedSeconds).toBe(1620);
  });
  it('un registro tardío conserva los datos pero no reactiva una sesión vencida', () => {
    const s = draft(),
      changed = structuredClone(s);
    changed.exercises[0].sets[0].weight = 30;
    const recorded = recordSessionActivity(s, changed, NOW + 30 * 60000);
    expect(recorded.status).toBe('paused');
    expect(recorded.elapsedSeconds).toBe(1020);
    expect(recorded.exercises[0].sets[0].weight).toBe(30);
  });
  it('continuar no suma el tiempo de pausa y un doble toque no reinicia el tramo', () => {
    const paused = reconcileInactivity(draft(), NOW + 3600000);
    const resumed = resumeSession(paused, NOW + 2 * 3600000);
    expect(resumed).toMatchObject({
      status: 'active',
      elapsedSeconds: 1020,
      runningSince: NOW + 2 * 3600000,
      lastActivityAt: NOW + 2 * 3600000,
      idlePausedAt: undefined,
    });
    expect(resumeSession(resumed, NOW + 3 * 3600000)).toBe(resumed);
    expect(reconcileInactivity(resumed, NOW + 3 * 3600000).elapsedSeconds).toBe(1920);
  });
  it('no cambia pausas manuales ni sesiones terminadas', () => {
    const manual = { ...draft(), status: 'paused' as const, runningSince: undefined };
    expect(reconcileInactivity(manual, NOW + 3600000)).toBe(manual);
    const done = {
      ...manual,
      status: 'finished' as const,
      finishedAt: new Date(NOW).toISOString(),
    };
    expect(reconcileInactivity(done, NOW + 3600000)).toBe(done);
    expect(resumeSession(done)).toBe(done);
  });
  it('un borrador antiguo comienza a vigilarse ahora sin recortar su pasado', () => {
    const legacy = { ...draft(), lastActivityAt: undefined };
    const migrated = reconcileInactivity(legacy, NOW + 900 * 60000);
    expect(migrated).toMatchObject({
      status: 'active',
      lastActivityAt: NOW + 900 * 60000,
      runningSince: NOW,
    });
    expect(reconcileInactivity(migrated, NOW + 915 * 60000).elapsedSeconds).toBe(120 + 915 * 60);
  });
  it('conserva el aviso al exportar/importar y exige revisión para finalizar', () => {
    const data = protocolFixture(NOW),
      s = draft();
    s.exercises[0].sets[0].completed = true;
    s.exercises[0].sets[0].reps = 10;
    data.draft = reconcileInactivity(s, NOW + 3600000);
    const restored = parseBackup(serializeBackup(data)).draft!;
    expect(restored).toEqual(data.draft);
    expect(() => finishSession(restored, undefined, NOW + 3600000)).toThrow('Revisá');
    const done = finishSession(
      restored,
      { minutes: 15, finishedAt: new Date(NOW + INACTIVITY_MS).toISOString() },
      NOW + 3600000,
    );
    expect(done.idlePausedAt).toBeUndefined();
    expect(done.status).toBe('finished');
  });
  it.each([NaN, Infinity, -1])('rechaza marcas inválidas en respaldos: %s', (lastActivityAt) => {
    const data = protocolFixture(NOW);
    data.draft = { ...draft(), lastActivityAt };
    expect(() => serializeBackup(data)).toThrow();
  });
});
