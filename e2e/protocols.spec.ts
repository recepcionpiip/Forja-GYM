import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { protocolFixture } from '../src/test-fixtures/protocols';
import type { AppData } from '../src/domain/types';
const A = 'Press de pecho en máquina',
  B = 'Remo en máquina con apoyo';
async function nav(page: Page, name: string) {
  await page.getByRole('navigation').getByRole('button', { name, exact: true }).click();
}
async function start(page: Page, beginner = false) {
  await page.goto('/');
  await nav(page, 'Perfil');
  const data = protocolFixture();
  if (beginner) data.profile!.level = 'beginner';
  page.once('dialog', (d) => d.accept());
  await page.getByLabel('Importar respaldo', { exact: true }).setInputFiles({
    name: 'protocolos-ficticios.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await expect.poll(async () => (await state(page))?.profile?.id).toBe(data.profile!.id);
  await nav(page, 'Inicio');
  await page.getByRole('button', { name: 'Continuar entrenamiento', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Sesión ficticia de protocolos', exact: true }),
  ).toBeVisible();
}
async function state(page: Page): Promise<AppData> {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const r = indexedDB.open('forja-gym', 1);
        r.onerror = () => reject(r.error);
        r.onsuccess = () => {
          const db = r.result;
          const q = db.transaction('state', 'readonly').objectStore('state').get('app');
          q.onsuccess = () => {
            resolve(q.result);
            db.close();
          };
          q.onerror = () => {
            reject(q.error);
            db.close();
          };
        };
      }),
  );
}
const card = (page: Page, name: string) =>
  page
    .locator('.workout-exercise')
    .filter({ has: page.getByRole('heading', { name, exact: true }) });
async function reps(page: Page, name: string, value = '10') {
  await page
    .getByRole('spinbutton', { name: `${name}, serie 1, repeticiones`, exact: true })
    .fill(value);
}
async function complete(page: Page, name: string) {
  await page.getByRole('button', { name: `Completar serie 1 de ${name}`, exact: true }).click();
}
test('superserie: orden, descanso, pausa offline, historial y respaldo', async ({
  page,
  context,
}, info) => {
  await start(page);
  const block = page.getByRole('region', { name: 'Superseries', exact: true });
  await block.getByText('Elegir pareja de ejercicios', { exact: true }).click();
  await block.getByRole('button', { name: 'Usar esta superserie', exact: true }).click();
  await expect(block).toContainText('Siguiente: A');
  await expect
    .poll(async () => (await state(page)).draft?.exercises[0].prescription.method)
    .toBe('superset');
  await reps(page, B);
  await complete(page, B);
  await expect(page.getByRole('alert')).toContainText('Seguí la ronda');
  expect((await state(page)).draft?.exercises[1].sets[0].completed).toBe(false);
  await reps(page, A);
  await complete(page, A);
  await expect(block).toContainText('Siguiente: B');
  await expect(page.getByRole('complementary', { name: 'Cronómetro de descanso' })).toContainText(
    '00:1',
  );
  await page.getByRole('button', { name: 'Cerrar cronómetro de descanso', exact: true }).click();
  await complete(page, B);
  await expect(block).toContainText('serie 2');
  await expect(page.getByRole('complementary', { name: 'Cronómetro de descanso' })).toContainText(
    '01:',
  );
  await page.getByRole('button', { name: 'Cerrar cronómetro de descanso', exact: true }).click();
  await expect(block.getByRole('button', { name: 'Desarmar superserie' })).toBeDisabled();
  await page.getByRole('button', { name: 'Pausar', exact: true }).click();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Continuar entrenamiento', exact: true }).click();
  await expect(block).toContainText('serie 2');
  await expect(block.getByRole('button', { name: 'Ir al siguiente ejercicio' })).toBeDisabled();
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await block.screenshot({ path: info.outputPath('superserie-mobile.png') });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Finalizar y guardar', exact: true }).click();
  await expect.poll(async () => (await state(page)).sessions.length).toBe(3);
  await nav(page, 'Progreso');
  await page
    .locator('.history-item')
    .filter({ has: page.getByText(`Pareja: ${B}`, { exact: true }) })
    .locator('summary')
    .click();
  await expect(page.getByText(`Pareja: ${B}`, { exact: true })).toBeVisible();
  await nav(page, 'Perfil');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar respaldo', exact: true }).click();
  const file = await download;
  const json = await readFile((await file.path())!, 'utf8');
  expect((JSON.parse(json) as AppData).sessions.at(-1)?.exercises[0].prescription.method).toBe(
    'superset',
  );
  page.once('dialog', (d) => d.accept());
  await page.getByLabel('Importar respaldo', { exact: true }).setInputFiles({
    name: 'roundtrip.json',
    mimeType: 'application/json',
    buffer: Buffer.from(json),
  });
  await expect.poll(async () => (await state(page)).sessions.length).toBe(3);
  await context.setOffline(false);
});
test('tempo: guía, registro, recarga y separación del historial', async ({ page }, info) => {
  await start(page);
  const exercise = card(page, A);
  await exercise.locator('.method-selector-summary').click();
  await exercise
    .getByRole('combobox', { name: `Método para ${A}`, exact: true })
    .selectOption('tempo');
  await exercise.getByRole('button', { name: 'Aplicar método', exact: true }).click();
  await expect(exercise).toContainText('Retorno controlado 3 s');
  await expect
    .poll(async () => (await state(page)).draft?.exercises[0].prescription.method)
    .toBe('tempo');
  await exercise
    .locator('.method-selector')
    .screenshot({ path: info.outputPath('tempo-mobile.png') });
  await reps(page, A);
  await complete(page, A);
  await expect
    .poll(async () => (await state(page)).draft?.exercises[0].sets[0].completed)
    .toBe(true);
  await page.reload();
  await page.getByRole('button', { name: 'Continuar entrenamiento', exact: true }).click();
  await expect(
    exercise.getByRole('spinbutton', { name: `${A}, serie 1, repeticiones`, exact: true }),
  ).toHaveValue('10');
  await exercise
    .getByRole('combobox', { name: `Método para ${A}`, exact: true })
    .selectOption('standard');
  await expect(
    exercise.getByRole('button', { name: 'Aplicar método', exact: true }),
  ).toBeDisabled();
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Finalizar y guardar', exact: true }).click();
  await expect.poll(async () => (await state(page)).sessions.length).toBe(3);
  await nav(page, 'Progreso');
  await page
    .getByRole('combobox', { name: 'Método de las cargas', exact: true })
    .selectOption('tempo');
  const saved = page
    .locator('.history-item')
    .filter({ has: page.getByText('Tempo 3–1–1–0', { exact: true }) });
  await saved.locator('summary').click();
  await expect(saved.getByText('Tempo 3–1–1–0', { exact: true })).toBeVisible();
});
test('principiante conserva tradicionales y recibe motivos de bloqueo', async ({ page }) => {
  await start(page, true);
  const block = page.getByRole('region', { name: 'Superseries', exact: true });
  await block.getByText('Elegir pareja de ejercicios', { exact: true }).click();
  await expect(block.getByRole('button', { name: 'Usar esta superserie' })).toBeDisabled();
  await expect(block).toContainText('etapa inicial');
  const exercise = card(page, A);
  await exercise.locator('.method-selector-summary').click();
  await exercise
    .getByRole('combobox', { name: `Método para ${A}`, exact: true })
    .selectOption('tempo');
  await expect(exercise.getByRole('button', { name: 'Aplicar método' })).toBeDisabled();
});
