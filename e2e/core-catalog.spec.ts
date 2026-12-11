import { expect, test, type Page } from '@playwright/test';
import { protocolFixture } from '../src/test-fixtures/protocols';
import { getExercise } from '../src/domain/exercises';

const ids = [
  'crunch',
  'reverse-crunch',
  'heel-taps',
  'bicycle-crunch',
  'side-plank-knees',
  'side-plank',
  'hollow-hold-tuck',
  'plank-shoulder-taps',
];
const nav = (page: Page, name: string) =>
  page.getByRole('navigation').getByRole('button', { name, exact: true }).click();

test('ocho abdominales con guías propias disponibles offline y a 320 px', async ({
  page,
  context,
}, info) => {
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await nav(page, 'Ejercicios');
  await page.getByRole('combobox', { name: 'Músculo', exact: true }).selectOption('abdominales');
  await page.getByRole('combobox', { name: 'Equipo', exact: true }).selectOption('bodyweight');
  await page.setViewportSize({ width: 320, height: 800 });
  for (const id of ids) {
    const exercise = getExercise(id);
    await page.getByRole('searchbox', { name: 'Buscar ejercicios' }).fill(exercise.englishName);
    await page
      .locator('.exercise-card')
      .filter({ has: page.getByRole('heading', { name: exercise.name, exact: true }) })
      .click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: exercise.name, exact: true })).toBeVisible();
    await expect
      .poll(() =>
        dialog.locator('img').evaluate(async (img) => {
          await (img as HTMLImageElement).decode();
          return (img as HTMLImageElement).naturalWidth;
        }),
      )
      .toBeGreaterThan(0);
    await expect(dialog).toContainText('Cómo realizarlo');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
    if (id === 'side-plank-knees') {
      await expect(dialog).toContainText('30 s = 15 s por lado');
      await page.screenshot({ path: info.outputPath('plancha-lateral-320.png') });
    }
    await dialog.getByRole('button', { name: /Cerrar/ }).click();
  }
});

test('cambiar abdominales conserva unidad y registro al recargar offline', async ({
  page,
  context,
}, info) => {
  const data = protocolFixture();
  const entry = data.draft!.exercises;
  ['dead-bug', 'plank'].forEach((id, i) => {
    entry[i].exerciseId = id;
    entry[i].exerciseName = getExercise(id).name;
    entry[i].prescription.exerciseId = id;
    entry[i].prescription.repsMin = i === 0 ? 8 : 20;
    entry[i].prescription.repsMax = i === 0 ? 12 : 40;
  });
  data.plans[0].days[0].exercises = entry.map((e) => ({ ...e.prescription }));
  await page.goto('/');
  await nav(page, 'Perfil');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByLabel('Importar respaldo', { exact: true }).setInputFiles({
    name: 'core-test.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await expect(page.getByText('Respaldo importado correctamente.')).toBeVisible();
  await nav(page, 'Inicio');
  await page.getByRole('button', { name: 'Continuar entrenamiento', exact: true }).click();
  for (const [i, target, amount, unit] of [
    [0, 'heel-taps', '12', 'repeticiones'],
    [1, 'side-plank', '30', 'segundos'],
  ] as const) {
    const card = page.locator('.workout-exercise').nth(i);
    await card
      .getByRole('button', { name: `Cambiar ejercicio: ${entry[i].exerciseName}`, exact: true })
      .click();
    const replacement = getExercise(target);
    await card.getByRole('button', { name: `Usar ${replacement.name}`, exact: true }).click();
    await expect(card.locator('.exercise-counting')).toContainText(
      i === 0 ? 'Cada toque' : '30 s = 15 s por lado',
    );
    await card
      .getByRole('spinbutton', { name: `${replacement.name}, serie 1, ${unit}`, exact: true })
      .fill(amount);
    await card
      .getByRole('button', { name: `Completar serie 1 de ${replacement.name}`, exact: true })
      .click();
    await expect(card.locator('.workout-set').first()).toHaveClass(/completed/);
    await page.getByRole('button', { name: 'Cerrar cronómetro de descanso', exact: true }).click();
  }
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Continuar entrenamiento', exact: true }).click();
  for (const name of ['Toques de talón alternos', 'Plancha lateral']) {
    const card = page
      .locator('.workout-exercise')
      .filter({ has: page.getByRole('heading', { name, exact: true }) });
    await expect(card.locator('.exercise-progress')).toHaveText('En curso · 1/3 series');
    await expect(
      card.getByRole('spinbutton', {
        name: `${name}, serie 1, ${name === 'Plancha lateral' ? 'segundos' : 'repeticiones'}`,
        exact: true,
      }),
    ).toHaveValue(name === 'Plancha lateral' ? '30' : '12');
  }
  await page.screenshot({ path: info.outputPath('abdominales-registro.png') });
});
