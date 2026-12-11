import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { exercises } from '../domain/exercises';
import ExerciseIllustration from '../components/ExerciseIllustration';
import { exerciseGuides } from './exercise-guides';

describe('guías visuales locales', () => {
  it('cubre el catálogo completo con imágenes locales reales y etiquetas accesibles', () => {
    expect(Object.keys(exerciseGuides).sort()).toEqual(exercises.map((e) => e.id).sort());
    const imageIds = new Set<string>();
    for (const e of exercises) {
      const imageId = e.id === 'leg-curl' ? 'seated-leg-curl' : e.id;
      imageIds.add(imageId);
      const guide = exerciseGuides[e.id];
      expect(guide.captions).toHaveLength(
        ['plank', 'side-plank', 'side-plank-knees', 'hollow-hold-tuck'].includes(e.id) ? 1 : 2,
      );
      const html = renderToStaticMarkup(
        createElement(ExerciseIllustration, { exercise: e, detailed: true }),
      );
      expect(html).toContain('exercise-art/' + imageId + '.webp');
      expect(html).toContain('alt=');
      expect(html).not.toMatch(/NaN|undefined|https?:|<script/);
      const file = readFileSync('public/exercise-art/' + imageId + '.webp');
      expect(file.subarray(0, 4).toString()).toBe('RIFF');
      expect(file.subarray(8, 12).toString()).toBe('WEBP');
      expect(file.length).toBeLessThan(250000);
    }
    expect(
      readdirSync('public/exercise-art')
        .filter((f) => f.endsWith('.webp'))
        .sort(),
    ).toEqual([...imageIds].map((id) => id + '.webp').sort());
  });
  it('documenta diferencias de técnica y conserva un presupuesto razonable para offline', () => {
    expect(exerciseGuides['hammer-curl'].note).toContain('neutro');
    expect(exerciseGuides['band-triceps'].note).toContain('pecho');
    expect(exerciseGuides.plank.note).toContain('segundos');
    const bytes = readdirSync('public/exercise-art')
      .filter((f) => f.endsWith('.webp'))
      .reduce((total, f) => total + readFileSync('public/exercise-art/' + f).length, 0);
    expect(bytes).toBeLessThan(8000000);
  });
});
