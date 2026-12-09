import { describe, it, expect } from 'vitest';
import { protocolFixture } from '../test-fixtures/protocols';
import {
  applySuperset,
  removeSuperset,
  supersetAvailability,
  nextSupersetSet,
  supersetRest,
} from './supersets';
import { applyTrainingMethod, methodAvailability, methodMinutes } from './methods';
import { calculateSessionVolume, recommendProgression } from './engine';
import { validateData, serializeBackup, parseBackup } from '../data/repository';
const NOW = Date.parse('2026-12-09T12:00:00Z');
const fixture = () => protocolFixture(NOW);
describe('superseries y tempo', () => {
  it('enlaza sin alterar volumen, alterna A/B y restaura ambos ejercicios', () => {
    const d = fixture(),
      original = structuredClone(d.draft!);
    const pair = applySuperset(d.draft!, 0, 1, d.profile!, d.sessions, NOW, 10);
    expect(d.draft).toEqual(original);
    expect(calculateSessionVolume([pair])).toEqual(calculateSessionVolume([original]));
    expect(nextSupersetSet(pair)).toEqual({ exerciseIndex: 0, setIndex: 0 });
    expect(supersetRest(pair, 0)).toBe(15);
    expect(supersetRest(pair, 1)).toBe(90);
    expect(removeSuperset(pair).exercises).toEqual(original.exercises);
    pair.exercises[0].sets[0].completed = true;
    pair.exercises[0].sets[0].reps = 10;
    expect(nextSupersetSet(pair)).toEqual({ exerciseIndex: 1, setIndex: 0 });
    expect(() => removeSuperset(pair)).toThrow();
    pair.exercises[1].sets[0].completed = true;
    expect(nextSupersetSet(pair)).toEqual({ exerciseIndex: 0, setIndex: 1 });
  });
  it.each([
    'beginner',
    'pain',
    'history',
    'time',
    'unequal',
    'short-rest',
    'equipment',
    'paused',
    'same',
  ] as const)('rechaza pareja: %s', (reason) => {
    const d = fixture();
    let b = 1;
    if (reason === 'beginner') d.profile!.level = 'beginner';
    if (reason === 'pain') d.draft!.discomfort = 'Molestia';
    if (reason === 'history') d.sessions = [];
    if (reason === 'time') d.profile!.minutes = 15;
    if (reason === 'unequal') d.draft!.exercises[1].sets.pop();
    if (reason === 'short-rest') d.draft!.exercises[1].prescription.restSeconds = 15;
    if (reason === 'equipment') d.profile!.equipment = ['bodyweight'];
    if (reason === 'paused') d.draft!.status = 'paused';
    if (reason === 'same') b = 0;
    expect(supersetAvailability(d.draft!, 0, b, d.profile!, d.sessions, NOW, 10).allowed).toBe(
      false,
    );
  });
  it('conserva pareja y tempo en respaldo y rechaza enlaces corruptos', () => {
    const d = fixture();
    d.draft = applySuperset(d.draft!, 0, 1, d.profile!, d.sessions, NOW, 10);
    expect(parseBackup(serializeBackup(d)).draft).toEqual(d.draft);
    d.draft.exercises[0].prescription.supersetPartnerId = 'cable-curl';
    expect(() => validateData(d)).toThrow();
  });
  it.each(['orphan', 'same', 'count', 'base', 'version', 'mixed'] as const)(
    'rechaza estructura importada: %s',
    (reason) => {
      const d = fixture();
      d.draft = applySuperset(d.draft!, 0, 1, d.profile!, d.sessions, NOW, 10);
      const a = d.draft.exercises[0],
        b = d.draft.exercises[1];
      if (reason === 'orphan') d.draft.exercises.pop();
      if (reason === 'same') a.prescription.supersetPartnerId = a.exerciseId;
      if (reason === 'count') b.sets.pop();
      if (reason === 'base') a.basePrescription = undefined;
      if (reason === 'version') a.prescription.methodVersion = undefined;
      if (reason === 'mixed') b.prescription.method = 'tempo';
      expect(() => validateData(d)).toThrow();
    },
  );
  it('tempo reserva 5 s por repetición, caminata y no mezcla progresión', () => {
    const d = fixture();
    const p = d.draft!.exercises[0].prescription;
    expect(methodMinutes({ ...p, method: 'tempo' })).toBe(8.5);
    const changed = applyTrainingMethod('tempo', d.draft!, 0, d.profile!, d.sessions, NOW, 10);
    expect(changed.exercises[0].sets.every((s) => !s.completed && s.reps === 0)).toBe(true);
    expect(parseBackup(serializeBackup({ ...d, draft: changed })).draft).toEqual(changed);
    expect(
      recommendProgression('chest-press', changed.exercises[0].prescription, d.sessions)
        .suggestedWeight,
    ).toBeUndefined();
    expect(
      methodAvailability('tempo', d.draft!, 0, { ...d.profile!, minutes: 25 }, d.sessions, NOW, 10)
        .allowed,
    ).toBe(false);
    expect(
      methodAvailability(
        'tempo',
        d.draft!,
        0,
        { ...d.profile!, level: 'beginner' },
        d.sessions,
        NOW,
        10,
      ).allowed,
    ).toBe(false);
  });
  it('bloquea mezcla, aplicación individual y cambios tras registrar', () => {
    const d = fixture();
    const pair = applySuperset(d.draft!, 0, 1, d.profile!, d.sessions, NOW);
    expect(methodAvailability('standard', pair, 0, d.profile!, d.sessions, NOW).allowed).toBe(
      false,
    );
    expect(() =>
      applyTrainingMethod('superset', d.draft!, 0, d.profile!, d.sessions, NOW),
    ).toThrow();
    const tempo = applyTrainingMethod('tempo', d.draft!, 0, d.profile!, d.sessions, NOW);
    tempo.exercises[0].sets[0].reps = 8;
    expect(methodAvailability('standard', tempo, 0, d.profile!, d.sessions, NOW).allowed).toBe(
      false,
    );
    expect(supersetAvailability(tempo, 0, 1, d.profile!, d.sessions, NOW).allowed).toBe(false);
  });
});
