import { describe, expect, it } from 'vitest';
import { allocateWalk } from './walking';
import { exerciseMinutes, generatePlan } from './engine';
import { EQUIPMENT, type Profile } from './types';

const profile = (overrides: Partial<Profile> = {}): Profile => ({
  id: 'person',
  name: 'Alex',
  age: 30,
  height: 175,
  initialWeight: 75,
  currentWeight: 75,
  level: 'intermediate',
  days: 5,
  minutes: 60,
  goal: 'muscle',
  equipment: [...EQUIPMENT],
  limitations: [],
  limitationNotes: '',
  professionalClearance: false,
  priorities: [],
  preferredSplit: 'auto',
  updatedAt: '2026-12-09T12:00:00.000Z',
  ...overrides,
});
const strong = { kind: 'strength', emphasis: 'strong' } as const;
const light = { kind: 'strength', emphasis: 'light' } as const;
const recovery = { kind: 'recovery', emphasis: 'recovery' } as const;

describe('Caminata integrada al presupuesto diario', () => {
  it('reserva diez minutos tras fuerza de 49 sin desplazarla ni superar una hora', () => {
    const result = allocateWalk(profile(), strong, 49);
    expect(result.walk).toMatchObject({ minutes: 10, intensity: 'easy' });
    expect(result.estimatedMinutes).toBe(59);
    expect(result.walk?.note).toContain('después de la fuerza y del abdomen');
  });

  it('no inventa tiempo adicional si sólo quedan tres minutos', () => {
    const result = allocateWalk(profile(), strong, 57);
    expect(result.walk).toBeUndefined();
    expect(result.estimatedMinutes).toBe(57);
    expect(result.warning).toContain('Quedan 3 min');
    expect(result.warning).toContain('no se desplaza la fuerza');
  });

  it('puede acortar la caminata a cinco minutos exactos y declara el ajuste', () => {
    const result = allocateWalk(profile(), strong, 55);
    expect(result.walk?.minutes).toBe(5);
    expect(result.walk?.note).toContain('Se ajustó a 5 min');
    expect(result.estimatedMinutes).toBe(60);
    expect(allocateWalk(profile(), strong, 55.1).walk).toBeUndefined();
  });

  it('ajusta el objetivo suave según objetivo principal o secundario y tipo de día', () => {
    for (const goal of ['fat-loss', 'recomposition', 'endurance', 'health'] as const) {
      expect(allocateWalk(profile({ goal }), light, 30).walk?.minutes).toBe(15);
      expect(allocateWalk(profile({ goal }), strong, 30).walk?.minutes).toBe(10);
    }
    for (const goal of ['muscle', 'strength'] as const)
      expect(allocateWalk(profile({ goal }), light, 30).walk?.minutes).toBe(10);
    expect(
      allocateWalk(profile({ goal: 'strength', secondaryGoal: 'health' }), light, 30).walk?.minutes,
    ).toBe(15);
  });

  it('recuperación suma sólo la caminata, sin añadir una sesión ficticia de veinte minutos', () => {
    const result = allocateWalk(profile({ goal: 'health' }), recovery, 20);
    expect(result.walk?.minutes).toBe(15);
    expect(result.estimatedMinutes).toBe(15);
    expect(result.walk?.note).not.toContain('después de la fuerza');
  });

  it('cansancio y descarga limitan la propuesta suave a diez minutos', () => {
    const p = profile({ goal: 'health' });
    expect(allocateWalk(p, light, 30, 'tired').walk?.minutes).toBe(10);
    expect(allocateWalk(p, recovery, 0, 'good', true).walk?.minutes).toBe(10);
    expect(allocateWalk(p, light, 30, 'good', true).walk?.minutes).toBe(10);
  });

  it('no programa caminata ante recuperación pobre o limitaciones de rodilla, cadera o espalda', () => {
    const poor = allocateWalk(profile(), recovery, 0, 'poor');
    expect(poor.walk).toBeUndefined();
    expect(poor.estimatedMinutes).toBe(0);
    expect(poor.warning).toContain('recuperación muy baja');
    for (const limitation of ['knee', 'hip', 'back'] as const) {
      const result = allocateWalk(
        profile({ limitations: [limitation], professionalClearance: true }),
        strong,
        30,
      );
      expect(result.walk).toBeUndefined();
      expect(result.estimatedMinutes).toBe(30);
      expect(result.warning).toContain('orientación individual');
    }
  });

  it('es independiente del sexo y del peso y no modifica el perfil', () => {
    const p = profile({ sex: 'female', currentWeight: 50 });
    const before = structuredClone(p);
    expect(allocateWalk(p, strong, 40)).toEqual(
      allocateWalk(profile({ sex: 'male', currentWeight: 100 }), strong, 40),
    );
    expect(p).toEqual(before);
  });

  it('rechaza presupuestos inválidos en vez de producir duración imposible', () => {
    for (const minutes of [-1, Number.NaN, Number.POSITIVE_INFINITY, 61])
      expect(() => allocateWalk(profile(), strong, minutes)).toThrow();
  });

  it('identifica planes nuevos aun sin caminatas aptas y preserva los tres focos', () => {
    const plan = generatePlan(profile());
    expect(plan.walkingVersion).toBe(1);
    for (const day of plan.days.filter((d) => d.emphasis === 'strong')) {
      expect(day.focus?.every((f) => f.exerciseIds.length === 3)).toBe(true);
      expect(day.walk?.minutes).toBe(10);
      expect(day.estimatedMinutes).toBeLessThanOrEqual(60);
    }
    const poor = generatePlan(profile(), [], 'poor');
    expect(poor.walkingVersion).toBe(1);
    expect(
      poor.days.every((d) => !d.walk && d.estimatedMinutes === 0 && d.exercises.length === 0),
    ).toBe(true);
    expect(poor.days.every((d) => d.note.includes('sin caminata programada'))).toBe(true);
  });

  it('en toda la matriz el total incluye fuerza, calentamiento y caminata disponible', () => {
    for (const level of ['beginner', 'intermediate', 'advanced'] as const)
      for (const days of [1, 3, 5, 6, 7])
        for (const minutes of [15, 30, 60]) {
          const plan = generatePlan(profile({ level, days, minutes }));
          for (const day of plan.days) {
            const strength =
              day.kind === 'strength'
                ? Math.ceil(
                    5 + day.exercises.reduce((sum, p) => sum + exerciseMinutes(p), 0) - 1e-9,
                  )
                : 0;
            expect(day.estimatedMinutes).toBe(strength + (day.walk?.minutes ?? 0));
            expect(day.estimatedMinutes).toBeLessThanOrEqual(minutes);
            if (day.walk) expect(day.walk.minutes).toBeGreaterThanOrEqual(5);
            else if (day.kind === 'strength')
              expect(
                plan.warnings.some(
                  (w) => w.startsWith(day.name + ':') && w.includes('No se reservó caminata'),
                ),
              ).toBe(true);
          }
        }
  });
});
