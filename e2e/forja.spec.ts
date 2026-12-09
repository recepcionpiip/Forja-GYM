import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import type { AppData } from '../src/domain/types';

// These are real browser flows against the production build, with real IndexedDB
// and service worker. No application state, network response or clock is mocked.
const runtimeErrors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  runtimeErrors.set(page, errors);
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
});
test.afterEach(async ({ page }) => {
  expect(
    runtimeErrors.get(page) ?? [],
    'No debería haber errores de ejecución en el navegador',
  ).toEqual([]);
});

async function readState(page: Page): Promise<AppData | undefined> {
  return page.evaluate(
    () =>
      new Promise<AppData | undefined>((resolve, reject) => {
        const request = indexedDB.open('forja-gym', 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains('state')) {
            db.close();
            resolve(undefined);
            return;
          }
          const tx = db.transaction('state', 'readonly');
          const get = tx.objectStore('state').get('app');
          get.onsuccess = () => {
            resolve(get.result as AppData | undefined);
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

async function fillProfile(page: Page, age = '30') {
  await page.getByRole('button', { name: 'Crear mi perfil', exact: true }).click();
  await page.getByRole('textbox', { name: 'Nombre', exact: true }).fill('Alex');
  await page.getByRole('spinbutton', { name: 'Edad', exact: true }).fill(age);
  await page.getByRole('spinbutton', { name: 'Altura (cm)', exact: true }).fill('175');
  await page.getByRole('spinbutton', { name: 'Peso inicial (kg)', exact: true }).fill('76');
  await page.getByRole('spinbutton', { name: 'Peso actual (kg)', exact: true }).fill('75');
  await page.getByRole('checkbox', { name: 'Mancuernas', exact: true }).check();
  await page.getByRole('checkbox', { name: 'Poleas', exact: true }).check();
  await page.getByRole('checkbox', { name: 'Máquinas', exact: true }).check();
  await expectNoHorizontalOverflow(page);
}

async function createProfile(page: Page) {
  await fillProfile(page);
  await page.getByRole('button', { name: 'Guardar perfil', exact: true }).click();
  await expect.poll(async () => (await readState(page))?.profile?.name).toBe('Alex');
  await expect.poll(async () => (await readState(page))?.plans.length).toBe(1);
}

async function navigate(page: Page, name: string) {
  await page.getByRole('navigation').getByRole('button', { name, exact: true }).click();
}

async function expectNoHorizontalOverflow(page: Page) {
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    body: document.body.scrollWidth,
    document: document.documentElement.scrollWidth,
  }));
  expect(dimensions.body).toBeLessThanOrEqual(dimensions.viewport + 1);
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport + 1);
}

test('alta adulta, plan real y perfil persisten después de recargar', async ({
  page,
}, testInfo) => {
  await expectNoHorizontalOverflow(page);
  await createProfile(page);
  const before = await readState(page);
  expect(before?.profile?.level).toBe('beginner');
  expect(before?.plans[0].days.filter((day) => day.kind === 'strength')).toHaveLength(3);
  expect(before?.plans[0].days.some((day) => day.exercises.length > 0)).toBe(true);
  await expectNoHorizontalOverflow(page);
  await page.screenshot({ path: testInfo.outputPath('inicio-mobile.png'), fullPage: true });
  await page.reload();
  await expect(page.getByRole('navigation')).toBeVisible();
  await navigate(page, 'Perfil');
  expect((await readState(page))?.profile?.name).toBe('Alex');
  expect((await readState(page))?.activePlanId).toBe(before?.activePlanId);
  await expectNoHorizontalOverflow(page);
});

test('un menor no puede completar el alta para generar rutinas', async ({ page }) => {
  await fillProfile(page, '17');
  await page.getByRole('button', { name: 'Guardar perfil', exact: true }).click();
  await expect(page.getByRole('spinbutton', { name: 'Edad', exact: true })).toBeVisible();
  expect(
    await page
      .getByRole('spinbutton', { name: 'Edad', exact: true })
      .evaluate((element) => (element as HTMLInputElement).validity.rangeUnderflow),
  ).toBe(true);
  expect((await readState(page))?.profile ?? null).toBeNull();
});

test('registra una serie real, conserva el borrador y guarda una sesión parcial', async ({
  page,
}, testInfo) => {
  await createProfile(page);
  await navigate(page, 'Rutinas');
  await page.getByRole('button', { name: 'Empezar sesión', exact: true }).first().click();
  await page.getByRole('button', { name: 'Comenzar entrenamiento', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pausar', exact: true })).toBeVisible();
  await page
    .getByRole('spinbutton', { name: /serie 1, peso en kg/ })
    .first()
    .fill('12');
  await page
    .getByRole('spinbutton', { name: /serie 1, repeticiones/ })
    .first()
    .fill('10');
  await page.getByRole('checkbox', { name: 'Buena técnica', exact: true }).first().check();
  await page
    .getByRole('button', { name: /^Completar serie 1 de/ })
    .first()
    .click();
  await expect(page.getByRole('complementary', { name: 'Cronómetro de descanso' })).toBeVisible();
  await expect
    .poll(async () => (await readState(page))?.draft?.exercises[0].sets[0].completed)
    .toBe(true);
  await page.getByRole('button', { name: 'Pausar', exact: true }).click();
  await expect.poll(async () => (await readState(page))?.draft?.status).toBe('paused');
  await expectNoHorizontalOverflow(page);
  await page.screenshot({ path: testInfo.outputPath('entrenamiento-mobile.png'), fullPage: true });
  await page.reload();
  await expect
    .poll(async () => (await readState(page))?.draft?.exercises[0].sets[0].weight)
    .toBe(12);
  // Navigation may reopen the active draft directly or offer a resume action.
  const finishButton = page.getByRole('button', { name: 'Finalizar y guardar', exact: true });
  if (!(await finishButton.isVisible()))
    await page.getByRole('button', { name: 'Continuar entrenamiento', exact: true }).click();
  await expect(finishButton).toBeVisible();
  page.once('dialog', (dialog) => dialog.accept());
  await finishButton.click();
  await expect.poll(async () => (await readState(page))?.sessions.length).toBe(1);
  const saved = await readState(page);
  expect(saved?.draft).toBeNull();
  expect(saved?.sessions[0].status).toBe('finished');
  const completedSets = saved?.sessions[0].exercises
    .flatMap((exercise) => exercise.sets)
    .filter((set) => set.completed);
  expect(completedSets).toHaveLength(1);
  expect(completedSets?.[0]).toMatchObject({ weight: 12, reps: 10, technique: true });
  await page.reload();
  expect((await readState(page))?.sessions).toHaveLength(1);
});

test('exporta, elimina y restaura un respaldo; rechaza versiones inválidas', async ({ page }) => {
  await createProfile(page);
  await navigate(page, 'Perfil');
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar respaldo', exact: true }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toMatch(/^forja-gym-\d{4}-\d{2}-\d{2}\.json$/);
  const path = await download.path();
  expect(path).not.toBeNull();
  const json = await readFile(path!, 'utf8');
  const backup = JSON.parse(json) as AppData;
  expect(backup.schemaVersion).toBe(1);
  expect(backup.profile?.name).toBe('Alex');
  expect(backup.plans).toHaveLength(1);

  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Eliminar todos mis datos', exact: true }).click();
  await expect.poll(async () => (await readState(page))?.profile).toBeNull();
  await navigate(page, 'Perfil');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByLabel('Importar respaldo', { exact: true }).setInputFiles({
    name: download.suggestedFilename(),
    mimeType: 'application/json',
    buffer: Buffer.from(json),
  });
  await expect.poll(async () => (await readState(page))?.profile?.name).toBe('Alex');
  expect((await readState(page))?.activePlanId).toBe(backup.activePlanId);
  await page.reload();
  await navigate(page, 'Perfil');
  await expect(page.getByRole('heading', { name: 'Alex', exact: true })).toBeVisible();

  await page.getByLabel('Importar respaldo', { exact: true }).setInputFiles({
    name: 'incompatible.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ ...backup, schemaVersion: 999 })),
  });
  await expect(page.getByRole('alert')).toContainText('Datos no válidos');
  expect((await readState(page))?.profile?.id).toBe(backup.profile?.id);
  expect((await readState(page))?.plans).toHaveLength(1);
});

test('biblioteca local y navegación siguen disponibles sin conexión', async ({ page, context }) => {
  await createProfile(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('navigation')).toBeVisible();
  expect(await page.evaluate(() => navigator.onLine)).toBe(false);
  expect((await readState(page))?.profile?.name).toBe('Alex');
  await navigate(page, 'Ejercicios');
  await expect(page.getByRole('heading', { name: /La técnica primero/ })).toBeVisible();
  await page.getByRole('searchbox', { name: 'Buscar ejercicios' }).fill('goblet');
  await expect(page.locator('.exercise-card')).toHaveCount(1);
  await page.getByRole('button', { name: /Sentadilla goblet/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Sentadilla goblet' });
  await expect(dialog).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Cómo realizarlo', exact: true })).toBeVisible();
  const close = page.getByRole('button', { name: 'Cerrar ejercicio', exact: true });
  await expect(close).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('button').last()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole('button', { name: /Sentadilla goblet/ })).toBeFocused();
  await expectNoHorizontalOverflow(page);
  await navigate(page, 'Rutinas');
  await expect(
    page.getByRole('button', { name: 'Empezar sesión', exact: true }).first(),
  ).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await context.setOffline(false);
});
