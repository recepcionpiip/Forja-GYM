import { expect, test, type Page } from '@playwright/test';
import { protocolFixture } from '../src/test-fixtures/protocols';
import { getExercise } from '../src/domain/exercises';
import { applySuperset } from '../src/domain/supersets';
import { EQUIPMENT, type AppData } from '../src/domain/types';

const A = 'Press de pecho en máquina';
const nav = (page: Page, name: string) =>
  page.getByRole('navigation').getByRole('button', { name, exact: true }).click();
async function start(page: Page, data = protocolFixture()) {
  await page.goto('/');
  await nav(page, 'Perfil');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByLabel('Importar respaldo', { exact: true }).setInputFiles({
    name: 'exercise-test.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await expect(page.getByText('Respaldo importado correctamente.')).toBeVisible();
  await nav(page, 'Inicio');
  await page.getByRole('button', { name: 'Continuar entrenamiento', exact: true }).click();
}
async function state(page: Page): Promise<AppData> {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open('forja-gym', 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const get = db.transaction('state', 'readonly').objectStore('state').get('app');
          get.onsuccess = () => {
            db.close();
            resolve(get.result);
          };
          get.onerror = () => {
            db.close();
            reject(get.error);
          };
        };
      }),
  );
}

test('completar reduce el ejercicio; revisar, corregir y volver offline conserva series y foco', async ({
  page,
  context,
}, info) => {
  await start(page);
  const card = page.locator('.workout-exercise').first();
  for (let series = 1; series <= 3; series++) {
    await card
      .getByRole('spinbutton', { name: `${A}, serie ${series}, peso en kg`, exact: true })
      .fill('20');
    await card
      .getByRole('spinbutton', { name: `${A}, serie ${series}, repeticiones`, exact: true })
      .fill('10');
    await card
      .getByRole('button', { name: `Completar serie ${series} de ${A}`, exact: true })
      .click();
    if (series < 3) await expect(card).not.toHaveClass(/is-collapsed/);
    else await expect(card.getByRole('heading', { name: A, exact: true })).toBeFocused();
    await page.getByRole('button', { name: 'Cerrar cronómetro de descanso', exact: true }).click();
  }
  await expect(card).toHaveClass(/is-collapsed/);
  await expect(card.locator('.exercise-progress')).toHaveText('Completado · 3/3 series');
  await expect(card.locator('.exercise-body')).toBeHidden();
  await card.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('ejercicio-completado.png'), scale: 'css' });
  await page.emulateMedia({ contrast: 'more', reducedMotion: 'reduce' });
  const expand = card.getByRole('button', { name: `Ver series de ${A}`, exact: true });
  await expect(expand).toHaveCSS('background-color', 'rgb(219, 234, 255)');
  await expect(expand).toHaveCSS('color', 'rgb(7, 19, 38)');
  await page.emulateMedia({ contrast: 'no-preference', reducedMotion: 'no-preference' });
  await card.getByRole('button', { name: `Ver series de ${A}`, exact: true }).click();
  await expect(
    card.getByRole('spinbutton', { name: `${A}, serie 1, peso en kg`, exact: true }),
  ).toHaveValue('20');
  await card
    .getByRole('spinbutton', { name: `${A}, serie 1, repeticiones`, exact: true })
    .fill('11');
  await expect(card).not.toHaveClass(/exercise-completed/);
  await expect(card.locator('.exercise-progress')).toHaveText('En curso · 2/3 series');
  await card.getByRole('button', { name: `Completar serie 1 de ${A}`, exact: true }).click();
  await expect(card).toHaveClass(/is-collapsed/);
  const saved = (await state(page)).draft!.exercises[0];
  await nav(page, 'Inicio');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Continuar entrenamiento', exact: true }).click();
  await expect(card).toHaveClass(/is-collapsed/);
  expect((await state(page)).draft!.exercises[0]).toEqual(saved);
  await card.getByRole('button', { name: `Ver series de ${A}`, exact: true }).click();
  await card.getByRole('button', { name: `Desmarcar serie 2 de ${A}`, exact: true }).click();
  await expect(card.locator('.exercise-progress')).toHaveText('En curso · 2/3 series');
  await page.setViewportSize({ width: 320, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole('button', { name: 'Pausar', exact: true }).click();
  await expect(
    card.getByRole('button', { name: `Cambiar ejercicio: ${A}`, exact: true }),
  ).toBeDisabled();
});

test('agrega series desde dos completadas, mantiene el descanso y conserva los resultados offline', async ({
  page,
  context,
}, info) => {
  const data = protocolFixture();
  const entry = data.draft!.exercises[0];
  entry.sets = entry.sets.slice(0, 2);
  entry.prescription.sets = 2;
  data.plans[0].days[0].exercises[0].sets = 2;
  data.profile!.minutes = 20;
  data.draft!.readiness = 'tired';
  await start(page, data);
  const card = page.locator('.workout-exercise').first();
  const add = card.getByRole('button', { name: 'Agregar serie', exact: true });
  const input = (i: number, name: string) =>
    card.getByRole('spinbutton', { name: `${A}, serie ${i}, ${name}`, exact: true });
  for (const i of [1, 2]) {
    await input(i, 'peso en kg').fill('20');
    await input(i, 'repeticiones').fill('10');
    await card.getByRole('button', { name: `Completar serie ${i} de ${A}` }).click();
  }
  await expect(card).toHaveClass(/is-collapsed/);
  await expect(card).toContainText('cansancio');
  await expect(card).toContainText('20 minutos');
  await expect(add).toBeEnabled();
  await expect(page.locator('.save-state')).toContainText('Guardado en este dispositivo');
  const before = (await state(page)).draft!;
  await page.setViewportSize({ width: 320, height: 800 });
  await card.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('sumar-serie.png'), scale: 'css' });
  await add.click();
  await expect(card.locator('.exercise-progress')).toHaveText('En curso · 2/3 series');
  await expect(card.getByText('Serie 3 · Extra', { exact: true })).toBeVisible();
  await expect(input(3, 'peso en kg')).toHaveValue('');
  await expect(input(3, 'repeticiones')).toHaveValue('');
  await expect.poll(async () => (await state(page)).draft!.exercises[0].sets.length).toBe(3);
  const after = (await state(page)).draft!;
  expect(after.restEndsAt).toBe(before.restEndsAt);
  expect(after.exercises[0].sets.slice(0, 2)).toEqual(before.exercises[0].sets);
  expect(after.exercises[0].prescription.sets).toBe(2);
  await page.getByRole('button', { name: 'Cerrar cronómetro de descanso' }).click();
  for (const i of [4, 5, 6]) {
    await add.click();
    await expect(card.locator('.workout-set')).toHaveCount(i);
  }
  await expect(add).toBeDisabled();
  await expect(card).toContainText('seis series');
  for (const i of [5, 4, 3]) {
    await card.getByRole('button', { name: 'Quitar última' }).click();
    await expect(card.locator('.workout-set')).toHaveCount(i);
  }
  await input(3, 'peso en kg').fill('22.5');
  await input(3, 'repeticiones').fill('8');
  await card.getByRole('button', { name: `Completar serie 3 de ${A}` }).click();
  await expect(card.locator('.exercise-progress')).toHaveText('Completado · 3/3 series');
  await expect(page.locator('.save-state')).toContainText('Guardado en este dispositivo');
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Continuar entrenamiento' }).click();
  await expect(card.locator('.exercise-progress')).toHaveText('Completado · 3/3 series');
  await page.getByRole('button', { name: 'Cerrar cronómetro de descanso' }).click();
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Finalizar y guardar' }).click();
  await expect.poll(async () => (await state(page)).draft).toBeNull();
  const saved = await state(page);
  expect(saved.sessions.at(-1)!.exercises[0].sets[2]).toMatchObject({
    weight: 22.5,
    reps: 8,
    completed: true,
  });
  expect(saved.plans).toEqual(data.plans);
});

test('cambio visible sin repetidos, confirmación de datos pendientes y persistencia offline', async ({
  page,
  context,
}, info) => {
  const data = protocolFixture();
  data.profile!.equipment = [...EQUIPMENT];
  const duplicate = structuredClone(data.draft!.exercises[0]);
  duplicate.exerciseId = 'floor-press';
  duplicate.exerciseName = getExercise('floor-press').name;
  duplicate.prescription.exerciseId = 'floor-press';
  duplicate.sets.forEach((set, i) => {
    set.id = `floor-${i}`;
  });
  data.draft!.exercises.push(duplicate);
  await start(page, data);
  const card = page.locator('.workout-exercise').first();
  const replacement = getExercise('dumbbell-bench').name;
  await card.getByRole('spinbutton', { name: `${A}, serie 1, peso en kg`, exact: true }).fill('25');
  await card.getByRole('button', { name: `Cambiar ejercicio: ${A}`, exact: true }).click();
  const panel = card.getByRole('region', { name: `Alternativas para ${A}`, exact: true });
  await expect(
    panel.getByRole('button', { name: `Usar ${duplicate.exerciseName}`, exact: true }),
  ).toHaveCount(0);
  await expect(
    panel.getByRole('button', { name: `Usar ${replacement}`, exact: true }),
  ).toContainText('Mancuernas');
  await page.screenshot({ path: info.outputPath('cambiar-ejercicio.png'), scale: 'css' });
  page.once('dialog', (dialog) => dialog.dismiss());
  await panel.getByRole('button', { name: `Usar ${replacement}`, exact: true }).click();
  await expect(
    card.getByRole('spinbutton', { name: `${A}, serie 1, peso en kg`, exact: true }),
  ).toHaveValue('25');
  page.once('dialog', (dialog) => dialog.accept());
  await panel.getByRole('button', { name: `Usar ${replacement}`, exact: true }).click();
  await expect(card.getByRole('heading', { name: replacement, exact: true })).toBeFocused();
  await expect(card.getByRole('spinbutton', { name: /serie 1, peso en kg/ })).toHaveValue('');
  const saved = await state(page);
  expect(saved.draft!.exercises[0].exerciseId).toBe('dumbbell-bench');
  expect(saved.plans).toEqual(data.plans);
  expect(saved.sessions).toEqual(data.sessions);
  expect(saved.draft!.exercises.slice(1)).toEqual(data.draft!.exercises.slice(1));
  await nav(page, 'Inicio');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Continuar entrenamiento', exact: true }).click();
  await expect(card.getByRole('heading', { name: replacement, exact: true })).toBeVisible();
  await card.getByRole('spinbutton', { name: /serie 1, repeticiones/ }).fill('10');
  await card.getByRole('button', { name: /^Completar serie 1 de/ }).click();
  await expect(
    card.getByRole('button', { name: `Cambiar ejercicio: ${replacement}`, exact: true }),
  ).toBeDisabled();
  await expect(card.getByText('Ya registraste series.', { exact: false })).toBeVisible();
});

test('superserie termina compacta sin perder el foco del siguiente ejercicio ni el descanso', async ({
  page,
}) => {
  const data = protocolFixture();
  // One remaining round in an existing pair, with the first two rounds already saved.
  data.draft = applySuperset(data.draft!, 0, 1, data.profile!, data.sessions);
  for (const entry of data.draft.exercises) {
    entry.sets.slice(0, 2).forEach((set) => {
      set.completed = true;
      set.reps = 10;
      set.weight = 20;
    });
  }
  await start(page, data);
  const cards = page.locator('.workout-exercise');
  for (let index = 0; index < 2; index++) {
    const card = cards.nth(index);
    await card.getByRole('spinbutton', { name: /serie 3, repeticiones/ }).fill('10');
    await card.getByRole('button', { name: /^Completar serie 3 de/ }).click();
    await expect(card).toHaveClass(/is-collapsed/);
    await expect(cards.nth(1).getByRole('heading', { level: 2 })).toBeFocused();
    await expect(page.getByRole('complementary', { name: 'Cronómetro de descanso' })).toBeVisible();
    await page.getByRole('button', { name: 'Cerrar cronómetro de descanso', exact: true }).click();
  }
  await expect(page.getByText('Superserie completada', { exact: true })).toBeVisible();
});

test('sin alternativas se explica el motivo y cancelar no cambia la sesión', async ({ page }) => {
  const data = protocolFixture();
  data.profile!.limitations = ['shoulder'];
  await start(page, data);
  const card = page.locator('.workout-exercise').first();
  await card.getByRole('button', { name: `Cambiar ejercicio: ${A}`, exact: true }).click();
  await expect(card.getByText('No hay otro ejercicio compatible', { exact: false })).toBeVisible();
  await card.getByRole('button', { name: 'Cancelar cambio de ejercicio', exact: true }).click();
  expect((await state(page)).draft!.exercises).toEqual(data.draft!.exercises);
  await expect(card.getByRole('heading', { name: A, exact: true })).toBeFocused();
});
