import { describe, expect, it } from 'vitest';
import { describeFocus, focusFamily, lookupFocus, type FocusKey } from './focus';
import { getExercise } from './exercises';
import { MUSCLES } from './types';

describe('Catálogo de variantes complementarias', () => {
  it('cada variante existe y trabaja directamente el grupo declarado', () => {
    for (const key of [...MUSCLES, 'back'] as FocusKey[]) {
      const definition = describeFocus(key);
      const ids = definition.families.flatMap((family) => family.ids);
      expect(new Set(ids).size, key).toBe(ids.length);
      for (const family of definition.families) {
        for (const id of family.ids) {
          const exercise = getExercise(id);
          expect(
            exercise.primary.some((muscle) => definition.muscles.includes(muscle)),
            `${key}: ${id}`,
          ).toBe(true);
          expect(focusFamily(id, key)).toBe(family.name);
        }
      }
      expect(lookupFocus(definition.muscles)?.key).toBe(key);
    }
  });

  it('no convierte cambios de equipo o curls femorales ambiguos en variedad adicional', () => {
    expect(focusFamily('chest-press', 'pecho')).toBe(focusFamily('dumbbell-bench', 'pecho'));
    expect(focusFamily('cable-curl', 'biceps')).toBe(focusFamily('dumbbell-curl', 'biceps'));
    expect(focusFamily('leg-curl', 'femorales')).toBeUndefined();
    expect(focusFamily('seated-leg-curl', 'femorales')).not.toBe(
      focusFamily('lying-leg-curl', 'femorales'),
    );
    expect(lookupFocus(['pecho', 'biceps'])).toBeUndefined();
  });
});
