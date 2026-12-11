import { describe, expect, it } from 'vitest';
import { protocolFixture } from '../test-fixtures/protocols';
import { getExercise } from './exercises';
import { compatible, getAlternatives, exerciseMinutes, calculateSessionVolume } from './engine';
import { replaceSessionExercise, sessionAlternatives } from './exercise-actions';

describe('variantes de abdominales', () => {
  it('ofrece opciones corporales por nivel y respeta limitaciones', () => {
    const profile = { ...protocolFixture().profile!, equipment: [], level: 'beginner' as const };
    for (const id of ['crunch', 'heel-taps', 'side-plank-knees']) {
      expect(compatible(getExercise(id), profile)).toBe(true);
      expect(compatible(getExercise(id), { ...profile, limitations: ['back'] })).toBe(false);
    }
    for (const id of [
      'reverse-crunch',
      'bicycle-crunch',
      'side-plank',
      'hollow-hold-tuck',
      'plank-shoulder-taps',
    ]) {
      expect(compatible(getExercise(id), profile)).toBe(false);
      expect(compatible(getExercise(id), { ...profile, level: 'intermediate' })).toBe(true);
    }
    expect(compatible(getExercise('side-plank-knees'), { ...profile, limitations: ['knee'] })).toBe(
      false,
    );
    expect(
      compatible(getExercise('plank-shoulder-taps'), {
        ...profile,
        level: 'advanced',
        limitations: ['wrist'],
      }),
    ).toBe(false);
  });

  it('sustituye sin convertir segundos a repeticiones ni repetir ejercicios del día', () => {
    const data = protocolFixture();
    const profile = { ...data.profile!, equipment: [] };
    const candidates = getAlternatives('dead-bug', profile).map((e) => e.id);
    expect(candidates).toEqual(
      expect.arrayContaining(['crunch', 'reverse-crunch', 'heel-taps', 'bicycle-crunch']),
    );
    expect(candidates).not.toContain('side-plank');
    expect(candidates).not.toContain('plank-shoulder-taps'); // no nuevos secundarios
    const session = data.draft!;
    session.exercises = session.exercises.map((entry, i) => ({
      ...entry,
      exerciseId: i === 0 ? 'plank' : 'side-plank',
      prescription: {
        ...entry.prescription,
        exerciseId: i === 0 ? 'plank' : 'side-plank',
        repsMin: 20,
        repsMax: 40,
      },
    }));
    expect(sessionAlternatives(session, 0, profile).map((e) => e.id)).not.toContain('side-plank');
    const before = structuredClone(session);
    const changed = replaceSessionExercise(session, 0, 'side-plank-knees', profile);
    expect(session).toEqual(before);
    expect(changed.exercises[0].prescription).toEqual({
      ...before.exercises[0].prescription,
      exerciseId: 'side-plank-knees',
    });
    expect(exerciseMinutes(changed.exercises[0].prescription)).toBe(
      exerciseMinutes(before.exercises[0].prescription),
    );
    expect(changed.exercises[1]).toEqual(before.exercises[1]);
    expect(() => replaceSessionExercise(session, 0, 'crunch', profile)).toThrow();
  });

  it('una serie lateral de ambos lados suma una sola serie directa y el aporte indirecto normal', () => {
    const session = protocolFixture().draft!;
    session.status = 'finished';
    session.exercises = [
      {
        ...session.exercises[0],
        exerciseId: 'side-plank',
        sets: [{ ...session.exercises[0].sets[0], weight: 0, reps: 30, completed: true }],
      },
    ];
    const volume = calculateSessionVolume([session]);
    expect(volume.abdominales).toBe(1);
    expect(volume.hombros).toBe(0.5);
    expect(volume.gluteos).toBe(0.5);
  });
});
