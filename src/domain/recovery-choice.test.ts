import { expect, it } from 'vitest';
import { protocolFixture } from '../test-fixtures/protocols';
import { prepareSession } from './session';
import { checkAdditionalSet } from './set-budget';
import { loadData, saveData, parseBackup, serializeBackup } from '../data/repository';

it.each(['poor', 'recent', 'volume'] as const)(
  'permite elegir sesión reducida por %s sin alterar el programa',
  (reason) => {
    const data = protocolFixture(),
      plan = data.plans[0],
      day = plan.days[0],
      now = Date.now();
    const history = reason === 'poor' ? [] : data.sessions;
    history.forEach((s) => {
      s.finishedAt = new Date(now - (reason === 'recent' ? 2 : 72) * 3600000).toISOString();
    });
    if (reason === 'volume') {
      for (let i = 0; i < 4; i++)
        history.push({ ...structuredClone(history[0]), id: `extra-${i}` });
    }
    const readiness = reason === 'poor' ? 'poor' : 'good';
    const before = structuredClone({ plan, history });
    const recommendation = prepareSession(plan, day, history, readiness, now);
    expect(recommendation.session).toBeNull();
    expect(recommendation.canOverrideRecovery).toBe(true);
    const choice = prepareSession(plan, day, history, readiness, now, {
      allowRecoveryOverride: true,
    });
    expect(choice.session!.recoveryOverride).toBe(true);
    expect(choice.session!.readiness).toBe(readiness);
    expect(choice.session!.exercises).toHaveLength(day.exercises.length);
    for (const e of choice.session!.exercises) {
      expect(e.sets).toHaveLength(1);
      expect(e.prescription).toMatchObject({ sets: 1, reduced: true, method: 'standard' });
      expect(e.sets[0]).toMatchObject({ weight: 0, reps: 0, completed: false });
      expect(e.sets[0].rir).toBeGreaterThanOrEqual(4);
    }
    expect(checkAdditionalSet(choice.session!, 0, data.profile!, history, now).allowed).toBe(false);
    expect({ plan, history }).toEqual(before);
    if (reason === 'volume') expect(choice.warnings.join(' ')).toContain('supera el presupuesto');
  },
);

it('la excepción no anula síntomas, molestias recientes ni días de recuperación', () => {
  const data = protocolFixture(),
    plan = data.plans[0],
    day = plan.days[0],
    now = Date.now();
  const options = { allowRecoveryOverride: true };
  expect(prepareSession(plan, day, [], 'symptoms', now, options).session).toBeNull();
  data.sessions[0].finishedAt = new Date(now - 3600000).toISOString();
  data.sessions[0].exercises[0].sets[0].pain = true;
  const pain = prepareSession(plan, day, data.sessions, 'poor', now, options);
  expect(pain.session).toBeNull();
  expect(pain.canOverrideRecovery).not.toBe(true);
  expect(
    prepareSession(plan, { ...day, kind: 'recovery' }, [], 'good', now, options).session,
  ).toBeNull();
  expect(
    prepareSession(plan, { ...day, id: 'unknown' }, [], 'good', now, options).session,
  ).toBeNull();
});

it('conserva la elección en IndexedDB y respaldos, aceptando registros anteriores', async () => {
  const data = protocolFixture();
  data.draft = prepareSession(data.plans[0], data.plans[0].days[0], [], 'poor', Date.now(), {
    allowRecoveryOverride: true,
  }).session;
  await saveData(data);
  const stored = await loadData();
  expect(stored.draft).toEqual(data.draft);
  expect(parseBackup(serializeBackup(stored)).draft!.recoveryOverride).toBe(true);
  expect(parseBackup(serializeBackup(protocolFixture())).draft!.recoveryOverride).toBeUndefined();
});
