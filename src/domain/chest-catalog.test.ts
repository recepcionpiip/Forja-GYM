import { describe, expect, it } from 'vitest';
import { protocolFixture } from '../test-fixtures/protocols';
import { getExercise } from './exercises';
import { compatible, getAlternatives, exerciseMinutes } from './engine';
import { focusFamily } from './focus';
import { replaceSessionExercise, sessionAlternatives } from './exercise-actions';

describe('cruces en polea', () => {
  it('requiere poleas, experiencia y ausencia de limitaciones incompatibles', () => {
    const profile = { ...protocolFixture().profile!, equipment: ['cable'] as const };
    const p = { ...profile, equipment: [...profile.equipment] };
    const exercise = getExercise('cable-crossover');
    expect(compatible(exercise, p)).toBe(true);
    expect(compatible(exercise, { ...p, level: 'advanced' })).toBe(true);
    expect(compatible(exercise, { ...p, level: 'beginner' })).toBe(false);
    expect(compatible(exercise, { ...p, equipment: ['bodyweight'] })).toBe(false);
    expect(compatible(exercise, { ...p, limitations: ['shoulder'] })).toBe(false);
    expect(compatible(exercise, { ...p, limitations: ['back'] })).toBe(false);
    expect(focusFamily(exercise.id, 'pecho')).toBe(focusFamily('pec-deck', 'pecho'));
    expect(exercise.primary).toEqual(['pecho']);
    expect(exercise.secondary).toEqual(['hombros']);
  });

  it('reemplaza aperturas en máquina sin cambiar dosis ni repetir el ejercicio', () => {
    const data = protocolFixture();
    const profile = {
      ...data.profile!,
      equipment: ['cable', 'machine'] as ('cable' | 'machine')[],
    };
    const session = data.draft!;
    session.exercises[0].exerciseId = 'pec-deck';
    session.exercises[0].prescription.exerciseId = 'pec-deck';
    expect(getAlternatives('pec-deck', profile).map((e) => e.id)).toContain('cable-crossover');
    expect(getAlternatives('cable-crossover', profile).map((e) => e.id)).toContain('pec-deck');
    const before = structuredClone(session);
    const changed = replaceSessionExercise(session, 0, 'cable-crossover', profile);
    expect(session).toEqual(before);
    expect(changed.exercises[0].prescription).toEqual({
      ...before.exercises[0].prescription,
      exerciseId: 'cable-crossover',
    });
    expect(exerciseMinutes(changed.exercises[0].prescription)).toBe(
      exerciseMinutes(before.exercises[0].prescription),
    );
    session.exercises.push(changed.exercises[0]);
    expect(sessionAlternatives(session, 0, profile).map((e) => e.id)).not.toContain(
      'cable-crossover',
    );
    expect(() => replaceSessionExercise(session, 0, 'cable-crossover', profile)).toThrow();
  });
});
