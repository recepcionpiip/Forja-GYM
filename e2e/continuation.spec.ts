import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { continuationFixture } from '../src/test-fixtures/continuation';
import { generatePlan } from '../src/domain/engine';
import type { AppData } from '../src/domain/types';

const nav = async (page: Page, name: string) =>
  page.getByRole('navigation').getByRole('button', { name, exact: true }).click();

async function state(page: Page): Promise<AppData> {
  return page.evaluate(
    () =>
      new Promise<AppData>((resolve, reject) => {
        const request = indexedDB.open('forja-gym', 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const get = db.transaction('state').objectStore('state').get('app');
          get.onsuccess = () => {
            resolve(get.result);
            db.close();
          };
          get.onerror = () => {
            reject(get.error);
            db.close();
          };
        };
      }),
  );
}

async function importData(page: Page, data: AppData) {
  await nav(page, 'Perfil');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByLabel('Importar respaldo', { exact: true }).setInputFiles({
    name: 'continuation-test.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await expect.poll(async () => (await state(page)).activePlanId).toBe(data.activePlanId);
}

async function completeOneSet(page: Page) {
  await page
    .getByRole('spinbutton', { name: /serie 1, peso en kg/ })
    .first()
    .fill('10');
  await page
    .getByRole('spinbutton', { name: /serie 1, repeticiones/ })
    .first()
    .fill('10');
  await page.getByRole('checkbox', { name: 'Buena técnica', exact: true }).first().check();
  await page
    .getByRole('button', { name: /^Completar serie 1 de/ })
    .first()
    .click();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Finalizar y guardar', exact: true }).click();
  await expect.poll(async () => (await state(page)).draft).toBeNull();
}

test('empezar en Espalda continúa por el tercero, incluso al regenerar y restaurar offline', async ({
  page,
  context,
}, info) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const data = continuationFixture(false);
  const third = data.plans[0].days[2];
  await page.goto('/');
  await importData(page, data);
  await nav(page, 'Rutinas');
  await page.getByRole('button', { name: 'Empezar sesión', exact: true }).nth(1).click();
  await page.getByRole('button', { name: 'Comenzar entrenamiento', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Espalda', exact: true })).toBeVisible();
  await completeOneSet(page);
  await nav(page, 'Inicio');
  const hero = page.locator('.hero');
  await expect(hero.getByRole('heading', { name: third.name, exact: true })).toBeVisible();
  await expect(hero).toContainText('Seguís después de Espalda. Sesión 3 de 5');
  const history = (await state(page)).sessions;
  expect(history).toHaveLength(1);
  expect(history[0].name).toBe('Espalda');

  await nav(page, 'Rutinas');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Revisar y generar rutina', exact: true }).click();
  await expect.poll(async () => (await state(page)).plans.length).toBe(2);
  expect((await state(page)).activePlanId).not.toBe(data.activePlanId);
  await nav(page, 'Inicio');
  await expect(hero.getByRole('heading', { name: third.name, exact: true })).toBeVisible();

  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(hero).toContainText('Seguís después de Espalda. Sesión 3 de 5');
  await page.screenshot({
    path: info.outputPath('continuidad-mobile.png'),
    fullPage: true,
    scale: 'css',
  });

  await nav(page, 'Perfil');
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar respaldo', exact: true }).click();
  const download = await downloadEvent;
  const backup = JSON.parse(await readFile((await download.path())!, 'utf8')) as AppData;
  expect(backup.sessions).toEqual(history);
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Eliminar todos mis datos', exact: true }).click();
  await expect.poll(async () => (await state(page)).profile).toBeNull();
  await importData(page, backup);
  await nav(page, 'Inicio');
  await expect(hero).toContainText('Seguís después de Espalda. Sesión 3 de 5');
  await hero.getByRole('button', { name: 'Empezar sesión', exact: true }).click();
  await page.getByRole('button', { name: 'Comenzar entrenamiento', exact: true }).click();
  await page.getByRole('button', { name: 'Pausar', exact: true }).click();
  await expect.poll(async () => (await state(page)).draft?.status).toBe('paused');
  await nav(page, 'Inicio');
  await expect(hero.getByRole('heading', { name: third.name, exact: true })).toBeVisible();
  await expect(
    hero.getByRole('button', { name: 'Continuar entrenamiento', exact: true }),
  ).toBeVisible();
  const draft = (await state(page)).draft!;
  await expect(hero).toContainText(`${draft.exercises.length} ejercicios`);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(
    hero.getByRole('button', { name: 'Continuar entrenamiento', exact: true }),
  ).toBeVisible();
  expect((await state(page)).sessions).toEqual(history);
  expect(errors).toEqual([]);
});

test('un cambio de estructura pide elegir y retoma desde la sesión elegida', async ({ page }) => {
  const data = continuationFixture();
  data.profile = { ...data.profile!, days: 6, preferredSplit: 'ppl' };
  const plan = generatePlan(data.profile, data.sessions);
  data.plans.push(plan);
  data.activePlanId = plan.id;
  await page.goto('/');
  await importData(page, data);
  await nav(page, 'Inicio');
  const hero = page.locator('.hero');
  await expect(
    hero.getByRole('heading', { name: 'Elegí tu próxima sesión', exact: true }),
  ).toBeVisible();
  await expect(hero).toContainText('Tu última sesión fue Espalda');
  await hero.getByRole('button', { name: 'Elegir sesión en Rutinas', exact: true }).click();
  await page.getByRole('button', { name: 'Empezar sesión', exact: true }).first().click();
  await page.getByRole('button', { name: 'Comenzar entrenamiento', exact: true }).click();
  await completeOneSet(page);
  await nav(page, 'Inicio');
  await expect(hero.getByRole('heading', { name: plan.days[1].name, exact: true })).toBeVisible();
  await expect(hero).toContainText(`Seguís después de ${plan.days[0].name}`);
  expect((await state(page)).sessions).toHaveLength(2);
});
