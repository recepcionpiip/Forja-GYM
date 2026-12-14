import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { protocolFixture } from '../src/test-fixtures/protocols';
import type { AppData } from '../src/domain/types';

const nav = (page: Page, name: string) =>
  page.getByRole('navigation').getByRole('button', { name, exact: true }).click();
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
function fixture(finished: boolean, now = Date.now()) {
  const data = protocolFixture(now);
  const session = data.draft!;
  session.startedAt = new Date(now - 86400000).toISOString();
  session.runningSince = now - 900 * 60000;
  session.exercises[0].sets[0] = {
    ...session.exercises[0].sets[0],
    weight: 24.5,
    reps: 10,
    completed: true,
    technique: true,
  };
  data.sessions = [];
  if (finished) {
    session.status = 'finished';
    session.finishedAt = new Date(now).toISOString();
    session.elapsedSeconds = 54000;
    session.runningSince = undefined;
    data.sessions = [session];
    data.draft = null;
  }
  return data;
}
async function load(page: Page, data: AppData) {
  await page.goto('/');
  await nav(page, 'Perfil');
  page.once('dialog', (d) => d.accept());
  await page.getByLabel('Importar respaldo', { exact: true }).setInputFiles({
    name: 'timing-test.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await expect(page.getByText('Respaldo importado correctamente.')).toBeVisible();
}
async function endValue(page: Page, iso: string) {
  return page.evaluate((iso) => {
    const d = new Date(iso);
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }, iso);
}

for (const [today, weeklyMinutes] of [
  ['2026-12-14T12:00:00-03:00', 0], // Monday: Sunday belongs to the previous week.
  ['2026-12-16T12:00:00-03:00', 60], // Wednesday: Tuesday belongs to this week.
] as const) {
  test(`sesión olvidada de 900 minutos exige revisar, termina ayer y conserva series offline · ${today.slice(0, 10)}`, async ({
    page,
    context,
  }, info) => {
    await page.clock.setFixedTime(new Date(today));
    const data = fixture(false, Date.parse(today)),
      draft = data.draft!;
    await load(page, data);
    await page.getByRole('button', { name: 'Continuar entrenamiento', exact: true }).click();
    await expect(page.getByText(/Esta sesión lleva más de 3 horas/)).toBeVisible();
    page.once('dialog', (d) => d.accept());
    await page.getByRole('button', { name: 'Finalizar y guardar', exact: true }).click();
    await expect(
      page.getByRole('form', { name: 'Corregir tiempo de entrenamiento' }),
    ).toBeVisible();
    expect((await state(page)).sessions).toHaveLength(0);
    await page.getByLabel('Duración real (minutos)', { exact: true }).fill('60');
    // Seconds are stripped by datetime-local to whole seconds; allow the original
    // start's milliseconds by choosing an end a little beyond the full hour.
    const end = new Date(Date.parse(draft.startedAt) + 61 * 60000).toISOString();
    await page.getByLabel('Terminó el', { exact: true }).fill(await endValue(page, end));
    await page.setViewportSize({ width: 320, height: 700 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
    await page.screenshot({
      path: info.outputPath('corregir-sesion-olvidada.png'),
      fullPage: true,
    });
    await page.getByRole('button', { name: 'Confirmar tiempo y finalizar', exact: true }).click();
    await expect.poll(async () => (await state(page)).sessions.length).toBe(1);
    const saved = (await state(page)).sessions[0];
    expect(saved.elapsedSeconds).toBe(3600);
    expect(saved.exercises).toEqual(draft.exercises);
    expect(saved.startedAt).toBe(draft.startedAt);
    expect(Math.abs(Date.parse(saved.finishedAt!) - Date.parse(end))).toBeLessThan(1000);
    expect((await state(page)).draft).toBeNull();
    await page.evaluate(async () => await navigator.serviceWorker.ready);
    await page.reload();
    await context.setOffline(true);
    await page.reload();
    await nav(page, 'Progreso');
    await expect(page.locator('.history-item summary')).toContainText('60 min');
    await nav(page, 'Inicio');
    // The history retains the corrected session even when a new week has started.
    await expect(
      page.locator('.stat').filter({ hasText: 'Tiempo para vos' }).locator('strong'),
    ).toHaveText(`${weeklyMinutes} min`);
  });
}

test('corrige historial, valida, cancela y conserva el cambio en respaldo y recarga', async ({
  page,
  context,
}) => {
  const data = fixture(true),
    original = data.sessions[0];
  await load(page, data);
  await nav(page, 'Progreso');
  await page.locator('.history-item summary').click();
  const edit = page.getByRole('button', { name: 'Corregir duración y horario', exact: true });
  await edit.click();
  await page.getByLabel('Duración real (minutos)', { exact: true }).fill('45');
  await page.getByRole('button', { name: 'Cancelar corrección', exact: true }).click();
  expect((await state(page)).sessions[0].elapsedSeconds).toBe(54000);
  await edit.click();
  await page.getByLabel('Duración real (minutos)', { exact: true }).fill('-5');
  const save = page.getByRole('button', { name: 'Guardar tiempo corregido', exact: true });
  await save.click();
  await expect(page.getByRole('form').getByRole('alert')).toContainText('mayor a cero');
  await page.getByLabel('Duración real (minutos)', { exact: true }).fill('45');
  await page
    .getByLabel('Terminó el', { exact: true })
    .fill(
      await endValue(page, new Date(Date.parse(original.startedAt) + 60 * 60000).toISOString()),
    );
  await page.evaluate(async () => await navigator.serviceWorker.ready);
  await context.setOffline(true);
  // One real failed write must stay visible and must not duplicate the session.
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args: Parameters<IDBObjectStore['put']>) {
      IDBObjectStore.prototype.put = put;
      throw new DOMException('Prueba de guardado fallido', 'QuotaExceededError');
    };
  });
  await save.click();
  await expect(page.getByRole('form').getByRole('alert')).toContainText('No se guardó');
  await save.click();
  await expect.poll(async () => (await state(page)).sessions[0].elapsedSeconds).toBe(2700);
  await page.reload();
  await nav(page, 'Progreso');
  await expect(page.locator('.history-item summary')).toContainText('45 min');
  await nav(page, 'Perfil');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar respaldo', exact: true }).click();
  const exported = JSON.parse(await readFile((await (await download).path())!, 'utf8'));
  expect(exported.sessions).toHaveLength(1);
  expect(exported.sessions[0].exercises).toEqual(original.exercises);
  expect(exported.sessions[0].elapsedSeconds).toBe(2700);
  page.once('dialog', (d) => d.accept());
  await page.getByLabel('Importar respaldo', { exact: true }).setInputFiles({
    name: 'corrected.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(exported)),
  });
  await expect.poll(async () => (await state(page)).sessions[0].elapsedSeconds).toBe(2700);
});
