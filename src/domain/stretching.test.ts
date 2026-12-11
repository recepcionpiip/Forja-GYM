import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { protocolFixture } from '../test-fixtures/protocols';
import { exercises } from './exercises';
import { MUSCLES, type Limitation } from './types';
import {
  dayStretches,
  selectStretches,
  sessionStretches,
  stretchDuration,
  stretches,
} from './stretching';

describe('cierre opcional con estiramientos', () => {
  const profile = protocolFixture().profile!;
  it('cubre los grupos del catálogo con ilustraciones locales completas y acotadas', () => {
    expect(new Set(stretches.map((s) => s.id)).size).toBe(12);
    expect(new Set(stretches.flatMap((s) => s.targets))).toEqual(new Set(MUSCLES));
    expect(readdirSync('public/stretch-art').sort()).toEqual(
      stretches.map((s) => `${s.id}.webp`).sort(),
    );
    let bytes = 0;
    for (const s of stretches) {
      const image = readFileSync(`public/stretch-art/${s.id}.webp`);
      expect(image.subarray(0, 4).toString()).toBe('RIFF');
      expect(image.subarray(8, 12).toString()).toBe('WEBP');
      expect(image.length).toBeLessThan(250_000);
      bytes += image.length;
      expect(s.instructions.length).toBeGreaterThanOrEqual(3);
      expect(s.caution.length).toBeGreaterThan(20);
    }
    expect(bytes).toBeLessThan(2_000_000);
  });
  it('elige por músculos principales y evita duplicar las guías compartidas', () => {
    const chest = selectStretches(['chest-press', 'cable-crossover'], profile);
    expect(chest.targets).toEqual(['pecho']);
    expect(chest.items.map((s) => s.id)).toEqual(['chest-stretch']);
    const full = selectStretches(
      exercises.map((e) => e.id),
      profile,
    );
    expect(full.uncovered).toEqual([]);
    expect(new Set(full.items.map((s) => s.id)).size).toBe(full.items.length);
    for (const s of full.items) expect(s.targets.some((m) => full.targets.includes(m))).toBe(true);
    expect(selectStretches([], profile).items).toEqual([]);
  });
  it.each<Limitation>(['back', 'knee', 'shoulder', 'wrist', 'hip'])(
    'excluye posturas incompatibles con %s aunque haya autorización profesional',
    (tag) => {
      const result = selectStretches(
        exercises.map((e) => e.id),
        { ...profile, limitations: [tag], professionalClearance: true },
      );
      expect(result.items.every((s) => !s.contraindications.includes(tag))).toBe(true);
      expect(result.uncovered.length).toBeGreaterThan(0);
    },
  );
  it('no asigna automáticamente a menores, notas pendientes ni días de recuperación', () => {
    expect(selectStretches(['chest-press'], { ...profile, age: 17 }).items).toEqual([]);
    expect(
      selectStretches(['chest-press'], { ...profile, limitationNotes: 'Evaluar hombro' }).reason,
    ).toContain('pendientes');
    const day = protocolFixture().plans[0].days[0];
    expect(dayStretches({ ...day, kind: 'recovery' }, profile).items).toEqual([]);
    expect(dayStretches(day, profile).targets).toContain('pecho');
  });
  it('usa series reales válidas y el ejercicio sustituido, sin alterar historial ni dosis', () => {
    const data = protocolFixture(),
      session = data.draft!;
    expect(sessionStretches(session, profile).items).toEqual([]);
    session.exercises[0].exerciseId = 'body-squat';
    Object.assign(session.exercises[0].sets[0], { completed: true, weight: 0, reps: 10 });
    const before = structuredClone(data);
    const result = sessionStretches(session, profile);
    expect(result.targets).toContain('cuadriceps');
    expect(result.targets).not.toContain('pecho');
    expect(data).toEqual(before);
    session.exercises[0].sets[0].reps = 0;
    expect(sessionStretches(session, profile).items).toEqual([]);
    session.exercises[0].sets[0].reps = NaN;
    expect(sessionStretches(session, profile).items).toEqual([]);
  });
  it('interrumpe las sugerencias ante molestias incluso en una serie pendiente', () => {
    const session = protocolFixture().draft!;
    Object.assign(session.exercises[0].sets[0], { completed: true, weight: 20, reps: 10 });
    session.exercises[1].sets[0].pain = true;
    expect(sessionStretches(session, profile).reason).toContain('molestias');
    session.exercises[1].sets[0].pain = false;
    session.discomfort = 'Dolor en el hombro';
    expect(sessionStretches(session, profile).items).toEqual([]);
    session.discomfort = '';
    expect(sessionStretches(session, profile).items).toHaveLength(1);
  });
  it('cuenta ambos lados, posiciones y transición una sola vez por guía', () => {
    const get = (id: string) => stretches.find((s) => s.id === id)!;
    expect(stretchDuration([])).toEqual({ minSeconds: 0, maxSeconds: 0 });
    expect(stretchDuration([get('chest-stretch')])).toEqual({ minSeconds: 50, maxSeconds: 70 });
    expect(stretchDuration([get('biceps-stretch')])).toEqual({ minSeconds: 30, maxSeconds: 40 });
    expect(stretchDuration([get('forearm-stretch')])).toEqual({ minSeconds: 90, maxSeconds: 130 });
  });
});
