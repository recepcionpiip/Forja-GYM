import { expect, it } from 'vitest';
import { protocolFixture } from '../test-fixtures/protocols';
import { prepareSession, restorePlannedSets } from './session';
import { replaceSessionExercise, sessionAlternatives } from './exercise-actions';
import { EQUIPMENT } from './types';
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
    expect(checkAdditionalSet(choice.session!, 0, data.profile!, history, now)).toMatchObject({
      allowed: true,
      recommended: false,
      reason: expect.stringMatching(/cansancio|reducida/),
    });
    expect({ plan, history }).toEqual(before);
    if (reason === 'volume') expect(choice.warnings.join(' ')).toContain('supera el presupuesto');
  },
);

it('requiere revisar molestias anteriores y no anula síntomas actuales ni días de recuperación', () => {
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
  expect(pain.canOverrideRecovery).toBe(true);
  expect(pain.needsDiscomfortReview).toBe(true);
  expect(
    prepareSession(plan, day, data.sessions, 'good', now, {
      ...options,
      recoveryMode: 'full',
      priorDiscomfortReviewed: true,
    }).session!.priorDiscomfortReviewed,
  ).toBe(true);
  expect(
    prepareSession(plan, day, data.sessions, 'symptoms', now, {
      ...options,
      recoveryMode: 'full',
      priorDiscomfortReviewed: true,
    }).session,
  ).toBeNull();
  expect(
    prepareSession(plan, { ...day, kind: 'recovery' }, [], 'good', now, options).session,
  ).toBeNull();
  expect(
    prepareSession(plan, { ...day, id: 'unknown' }, [], 'good', now, options).session,
  ).toBeNull();
});

it.each(['poor', 'tired', 'recent', '48h', 'volume'] as const)(
  'ofrece todas las series originales por %s, sin recortes ni pesos inventados',
  (reason) => {
    const data = protocolFixture(),
      plan = data.plans[0],
      day = plan.days[0],
      now = Date.now();
    const history = reason === 'poor' || reason === 'tired' ? [] : data.sessions;
    history.forEach((s) => {
      s.finishedAt = new Date(
        now - (reason === 'recent' ? 2 : reason === '48h' ? 30 : 72) * 3600000,
      ).toISOString();
    });
    if (reason === 'volume')
      for (let i = 0; i < 4; i++)
        history.push({ ...structuredClone(history[0]), id: `extra-${i}` });
    const readiness = reason === 'poor' || reason === 'tired' ? reason : 'good';
    expect(prepareSession(plan, day, history, readiness, now).canOverrideRecovery).toBe(true);
    const before = structuredClone({ plan, history });
    const session = prepareSession(plan, day, history, readiness, now, {
      allowRecoveryOverride: true,
      recoveryMode: 'full',
    }).session!;
    expect(session.recoveryMode).toBe('full');
    session.exercises.forEach((e, index) => {
      expect(e.prescription).toEqual(day.exercises[index]);
      expect(e.sets).toHaveLength(day.exercises[index].sets);
      expect(e.sets.every((s) => !s.completed && s.weight === 0 && s.reps === 0)).toBe(true);
    });
    expect({ plan, history }).toEqual(before);
  },
);

it('restaura un borrador reducido anterior conservando cargas, series, tiempos y reemplazos', () => {
  const data = protocolFixture(),
    plan = data.plans[0],
    day = plan.days[0];
  let draft = prepareSession(plan, day, [], 'poor', Date.now(), {
    allowRecoveryOverride: true,
  }).session!;
  delete draft.recoveryMode; // 0.10.1
  data.profile!.equipment = [...EQUIPMENT];
  const replacement = sessionAlternatives(draft, 1, data.profile!)[0];
  expect(replacement).toBeDefined();
  draft = replaceSessionExercise(draft, 1, replacement.id, data.profile!);
  draft.exercises[0].sets[0] = {
    ...draft.exercises[0].sets[0],
    weight: 20,
    reps: 10,
    rir: 3,
    completed: true,
  };
  const before = structuredClone(draft);
  const full = restorePlannedSets(draft, day);
  expect(full.id).toBe(draft.id);
  expect(full.runningSince).toBe(draft.runningSince);
  expect(full.recoveryMode).toBe('full');
  full.exercises.forEach((e, index) => {
    expect(e.exerciseId).toBe(before.exercises[index].exerciseId);
    expect(e.sets[0]).toEqual(before.exercises[index].sets[0]);
    expect(e.sets).toHaveLength(day.exercises[index].sets);
    expect(e.sets.slice(1).every((s) => !s.completed && s.weight === 0)).toBe(true);
  });
  expect(draft).toEqual(before);
  expect(() => restorePlannedSets({ ...draft, status: 'finished' }, day)).toThrow();
  expect(() => restorePlannedSets({ ...draft, discomfort: 'dolor actual' }, day)).toThrow();
  expect(() => restorePlannedSets(full, day)).toThrow();
});

it('guarda e importa el modo completo y la revisión sin eliminar el antecedente', async () => {
  const data = protocolFixture(),
    now = Date.now();
  data.sessions[0].finishedAt = new Date(now - 3600000).toISOString();
  data.sessions[0].discomfort = 'Molestia anterior';
  data.draft = prepareSession(data.plans[0], data.plans[0].days[0], data.sessions, 'good', now, {
    allowRecoveryOverride: true,
    recoveryMode: 'full',
    priorDiscomfortReviewed: true,
  }).session;
  await saveData(data);
  const stored = parseBackup(serializeBackup(await loadData()));
  expect(stored.draft).toEqual(data.draft);
  expect(stored.draft!.recoveryMode).toBe('full');
  expect(stored.draft!.priorDiscomfortReviewed).toBe(true);
  expect(stored.sessions[0].discomfort).toBe('Molestia anterior');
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
