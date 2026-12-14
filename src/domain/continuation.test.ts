import { describe, expect, it } from 'vitest';
import { trainingContinuation } from './continuation';
import { generatePlan } from './engine';
import { parseBackup, serializeBackup } from '../data/repository';
import { continuationFixture, finishedDay } from '../test-fixtures/continuation';

describe('continuidad de entrenamiento', () => {
  it('conserva en el respaldo el día elegido sin registrar ni reordenar sesiones', () => {
    const data = continuationFixture();
    const plan = data.plans[0];
    const choice = { planId: plan.id, dayId: plan.days[0].id };
    const restored = parseBackup(serializeBackup({ ...data, nextWorkout: choice }));
    const { next, suggested, needsChoice } = trainingContinuation(restored);
    expect(next?.id).toBe(choice.dayId);
    expect(suggested?.id).toBe(plan.days[2].id);
    expect(needsChoice).toBe(false);
    expect(restored.sessions).toEqual(data.sessions);
    expect(restored.plans).toEqual(data.plans);
  });

  it('excluye recuperación y días ajenos al elegir o importar la próxima sesión', () => {
    const data = continuationFixture();
    const plan = data.plans[0];
    plan.days.push({ ...plan.days[0], id: 'rest', kind: 'recovery', exercises: [], weekday: 6 });
    for (const nextWorkout of [
      { planId: plan.id, dayId: 'rest' },
      { planId: 'otro', dayId: plan.days[0].id },
    ]) {
      const invalid = { ...data, nextWorkout };
      expect(trainingContinuation(invalid).next?.id).toBe(plan.days[2].id);
      expect(() => parseBackup(JSON.stringify(invalid))).toThrow(/día de fuerza del plan activo/);
    }
  });

  it('empieza por el primer día sólo si no hay sesiones realizadas', () => {
    const data = continuationFixture(false);
    expect(trainingContinuation(data).next?.id).toBe(data.plans[0].days[0].id);
  });

  it('sigue después de Espalda aunque Pecho nunca se haya registrado', () => {
    const data = continuationFixture();
    expect(data.sessions[0].name).toBe('Espalda');
    expect(trainingContinuation(data).next?.id).toBe(data.plans[0].days[2].id);
    expect(data.sessions).toHaveLength(1);
  });

  it('recupera la posición al regenerar un plan equivalente y restaurar el respaldo', () => {
    const data = continuationFixture();
    const plan = generatePlan(data.profile!, data.sessions);
    data.plans.push(plan);
    data.activePlanId = plan.id;
    expect(plan.days[1].id).not.toBe(data.sessions[0].dayId);
    const restored = parseBackup(serializeBackup(data));
    expect(trainingContinuation(restored).next?.id).toBe(plan.days[2].id);
    expect(restored.sessions).toEqual(data.sessions);
  });

  it('ordena por fecha de finalización, sin modificar el orden del historial', () => {
    const data = continuationFixture();
    const older = finishedDay(data.plans[0], 0, '2020-01-01T12:00:00.000Z');
    data.sessions.push(older);
    expect(trainingContinuation(data).last?.id).toBe(data.sessions[0].id);
    expect(trainingContinuation(data).next?.id).toBe(data.plans[0].days[2].id);
    expect(data.sessions.at(-1)?.id).toBe(older.id);
  });

  it('vuelve al primer día tras el último, omitiendo recuperación', () => {
    const data = continuationFixture();
    data.plans[0].days.push({
      id: 'recovery',
      name: 'Recuperación',
      kind: 'recovery',
      weekday: 6,
      exercises: [],
      estimatedMinutes: 20,
      note: 'Día sin fuerza',
    });
    const days = data.plans[0].days.filter((d) => d.kind === 'strength');
    data.sessions = [finishedDay(data.plans[0], days.length - 1, new Date().toISOString())];
    expect(trainingContinuation(data).next?.id).toBe(days[0].id);
  });

  it('no reinicia al cambiar de semana', () => {
    const data = continuationFixture();
    data.sessions = [finishedDay(data.plans[0], 1, '2020-01-01T12:00:00.000Z')];
    expect(trainingContinuation(data).next?.id).toBe(data.plans[0].days[2].id);
  });

  it('ignora sesiones vacías y cardio aislado', () => {
    const data = continuationFixture();
    const empty = finishedDay(data.plans[0], 0, new Date().toISOString());
    empty.exercises.forEach((e) => e.sets.forEach((s) => (s.completed = false)));
    data.sessions.push(empty);
    data.cardio.push({
      id: 'walk',
      date: '2026-12-10',
      type: 'walk',
      minutes: 20,
      intensity: 'easy',
    });
    expect(trainingContinuation(data).next?.id).toBe(data.plans[0].days[2].id);
  });

  it('una sesión parcial finalizada con una serie realizada sí avanza', () => {
    const data = continuationFixture();
    data.sessions[0].exercises.forEach((e) => e.sets.forEach((s) => (s.completed = false)));
    data.sessions[0].exercises[0].sets[0].completed = true;
    expect(trainingContinuation(data).next?.id).toBe(data.plans[0].days[2].id);
  });

  it('no usa un borrador como sesión finalizada', () => {
    const data = continuationFixture();
    data.draft = {
      ...finishedDay(data.plans[0], 0, new Date().toISOString()),
      status: 'paused',
      finishedAt: undefined,
    };
    expect(trainingContinuation(data).next?.id).toBe(data.plans[0].days[2].id);
  });

  it('pide elegir si cambia la estructura, y retoma después de la elección realizada', () => {
    const data = continuationFixture();
    const plan = generatePlan({ ...data.profile!, days: 6, preferredSplit: 'ppl' }, []);
    data.plans.push(plan);
    data.activePlanId = plan.id;
    expect(trainingContinuation(data)).toMatchObject({ next: undefined, needsChoice: true });
    data.sessions.push(finishedDay(plan, 1, new Date().toISOString()));
    expect(trainingContinuation(data).next?.id).toBe(plan.days[2].id);
  });

  it('no transfiere posiciones si se reordenan días con la misma cantidad y split', () => {
    const data = continuationFixture();
    const plan = structuredClone(data.plans[0]);
    plan.id = 'reordered';
    [plan.days[0], plan.days[1]] = [plan.days[1], plan.days[0]];
    data.plans.push(plan);
    data.activePlanId = plan.id;
    expect(trainingContinuation(data).needsChoice).toBe(true);
  });

  it('sin plan de fuerza no inventa una próxima sesión', () => {
    const data = continuationFixture();
    data.activePlanId = null;
    expect(trainingContinuation(data)).toMatchObject({ next: undefined, needsChoice: false });
  });
});
