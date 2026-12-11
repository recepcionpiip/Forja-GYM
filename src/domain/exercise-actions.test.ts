import { describe, expect, it } from 'vitest';
import { protocolFixture } from '../test-fixtures/protocols';
import { EQUIPMENT } from './types';
import { getExercise } from './exercises';
import {
  hasPendingExerciseData,
  isExerciseComplete,
  replaceSessionExercise,
  sessionAlternatives,
} from './exercise-actions';

function setup() {
  const data = protocolFixture();
  const profile = { ...data.profile!, equipment: [...EQUIPMENT] };
  return { session: data.draft!, profile };
}

describe('Cierre y sustitución en sesión', () => {
  it('sólo completa con todas las series y vuelve a pendiente al desmarcar o añadir', () => {
    const { session } = setup();
    const entry = session.exercises[0];
    expect(isExerciseComplete({ ...entry, sets: [] })).toBe(false);
    entry.sets[0].completed = true;
    expect(isExerciseComplete(entry)).toBe(false);
    entry.sets.forEach((set) => {
      set.completed = true;
    });
    expect(isExerciseComplete(entry)).toBe(true);
    expect(
      isExerciseComplete({
        ...entry,
        sets: [...entry.sets, { ...entry.sets[0], completed: false }],
      }),
    ).toBe(false);
    entry.sets[1].completed = false;
    expect(isExerciseComplete(entry)).toBe(false);
  });

  it('excluye repetidos y valida otra vez al aplicar, también con restricciones', () => {
    const { session, profile } = setup();
    const candidate = sessionAlternatives(session, 0, profile)[0];
    expect(candidate).toBeDefined();
    session.exercises.push({ ...structuredClone(session.exercises[0]), exerciseId: candidate.id });
    expect(sessionAlternatives(session, 0, profile).map((item) => item.id)).not.toContain(
      candidate.id,
    );
    expect(() => replaceSessionExercise(session, 0, candidate.id, profile)).toThrow(/no esté/);
    expect(() => replaceSessionExercise(session, 0, 'machine-row', profile)).toThrow();
    expect(() => replaceSessionExercise(session, 0, 'desconocido', profile)).toThrow();
    expect(sessionAlternatives(session, 0, { ...profile, limitations: ['shoulder'] })).toHaveLength(
      0,
    );
    expect(
      sessionAlternatives(session, 0, {
        ...profile,
        limitationNotes: 'Sin evaluar',
        professionalClearance: false,
      }),
    ).toHaveLength(0);
  });

  it('reinicia resultados sin mutar la sesión ni transferir cargas y conserva prescripción, reloj y otros registros', () => {
    const { session, profile } = setup();
    session.restEndsAt = Date.now() + 90000;
    session.exercises[0].sets[0].weight = 42.5;
    session.exercises[0].sets[0].reps = 11;
    session.exercises[1].sets[0].completed = true;
    const original = structuredClone(session);
    const id = sessionAlternatives(session, 0, profile)[0].id;
    const next = replaceSessionExercise(session, 0, id, profile);
    expect(session).toEqual(original);
    expect(next.exercises[1]).toEqual(original.exercises[1]);
    expect(next.restEndsAt).toBe(original.restEndsAt);
    expect(next.exercises[0].exerciseName).toBe(getExercise(id).name);
    expect(next.exercises[0].prescription).toEqual({
      ...original.exercises[0].prescription,
      exerciseId: id,
    });
    expect(next.exercises[0].sets).toHaveLength(3);
    for (const set of next.exercises[0].sets)
      expect(set).toMatchObject({
        weight: 0,
        reps: 0,
        rir: 2,
        completed: false,
        technique: false,
        pain: false,
      });
    expect(hasPendingExerciseData(original.exercises[0])).toBe(true);
    expect(hasPendingExerciseData(next.exercises[0])).toBe(false);
  });

  it('rechaza reemplazo tras completar una serie, durante pausa o con un método especial', () => {
    const { session, profile } = setup();
    const id = sessionAlternatives(session, 0, profile)[0].id;
    session.status = 'paused';
    expect(() => replaceSessionExercise(session, 0, id, profile)).toThrow(/Continuá/);
    session.status = 'active';
    session.exercises[0].prescription.method = 'superset';
    expect(() => replaceSessionExercise(session, 0, id, profile)).toThrow(/superserie/);
    session.exercises[0].prescription.method = 'standard';
    session.exercises[0].sets[0].completed = true;
    expect(() => replaceSessionExercise(session, 0, id, profile)).toThrow(/registraste/);
  });

  it('detecta cambios de RIR, técnica o molestias que se perderían aunque no haya kilos', () => {
    const { session } = setup();
    const entry = session.exercises[0];
    expect(hasPendingExerciseData(entry)).toBe(false);
    for (const changes of [{ rir: 0 }, { technique: true }, { pain: true }]) {
      expect(hasPendingExerciseData({ ...entry, sets: [{ ...entry.sets[0], ...changes }] })).toBe(
        true,
      );
    }
  });
});
