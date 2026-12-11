import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { protocolFixture } from '../src/test-fixtures/protocols';
import type { AppData } from '../src/domain/types';
const nav = (page: Page, name: string) =>
  page.getByRole('navigation').getByRole('button', { name, exact: true }).click();

test('borrador antiguo empieza a vigilarse sin recortes; pausa fallida permite reintentar', async ({
  page,
}) => {
  const now = Date.now();
  await page.clock.install({ time: new Date(now) });
  const data = protocolFixture(now);
  data.sessions = [];
  data.draft!.startedAt = new Date(now - 900 * 60000).toISOString();
  data.draft!.runningSince = now - 900 * 60000;
  await load(page, data);
  const loaded = (await state(page)).draft!;
  expect(loaded.status).toBe('active');
  expect(loaded.lastActivityAt).toBeGreaterThanOrEqual(now);
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function () {
      IDBObjectStore.prototype.put = put;
      throw new DOMException('Prueba de pausa sin guardar', 'QuotaExceededError');
    };
  });
  await page.clock.fastForward(900000);
  await expect(page.getByRole('region', { name: 'Sesión pausada por inactividad' })).toBeVisible();
  await expect(page.locator('.error-banner')).toContainText('No se pudo guardar');
  expect((await state(page)).draft!.status).toBe('active');
  await page.getByRole('button', { name: 'Reintentar guardado', exact: true }).click();
  await expect.poll(async () => (await state(page)).draft!.status).toBe('paused');
  expect((await state(page)).draft!.elapsedSeconds).toBeGreaterThanOrEqual(915 * 60);
  await page.getByRole('button', { name: 'Revisar y terminar', exact: true }).click();
  await expect(
    page.getByText('No hay series completadas para guardar.', { exact: false }),
  ).toBeVisible();
  expect((await state(page)).sessions).toHaveLength(0);
});
async function state(page: Page): Promise<AppData> {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const r = indexedDB.open('forja-gym', 1);
        r.onerror = () => reject(r.error);
        r.onsuccess = () => {
          const db = r.result;
          const get = db.transaction('state', 'readonly').objectStore('state').get('app');
          get.onsuccess = () => {
            db.close();
            resolve(get.result);
          };
        };
      }),
  );
}
async function load(page: Page, data: AppData) {
  await page.goto('/');
  await nav(page, 'Perfil');
  page.once('dialog', (d) => d.accept());
  await page.getByLabel('Importar respaldo', { exact: true }).setInputFiles({
    name: 'idle-test.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await expect.poll(async () => (await state(page)).draft?.id).toBe(data.draft!.id);
}
test('15 minutos desde el último registro: pausa global, continuar y pausa manual', async ({
  page,
}, info) => {
  // Deliberately control the browser clock to test a real 15-minute threshold
  // without changing the application's production timeout.
  const now = Date.now();
  await page.clock.install({ time: new Date(now) });
  const data = protocolFixture(now);
  data.sessions = [];
  data.draft!.lastActivityAt = now;
  await load(page, data);
  await page.getByRole('button', { name: 'Continuar entrenamiento', exact: true }).click();
  await page.clock.fastForward(10 * 60000);
  await page
    .getByRole('spinbutton', { name: /serie 1, peso en kg/ })
    .first()
    .fill('24.5');
  await expect
    .poll(async () => (await state(page)).draft!.lastActivityAt)
    .toBeGreaterThanOrEqual(now + 10 * 60000);
  const last = (await state(page)).draft!.lastActivityAt!;
  await nav(page, 'Inicio');
  await page.clock.fastForward(14 * 60000);
  expect((await state(page)).draft!.status).toBe('active');
  await nav(page, 'Rutinas');
  await page.clock.fastForward(60000);
  const notice = page.getByRole('region', { name: 'Sesión pausada por inactividad' });
  await expect(notice).toBeVisible();
  await expect.poll(async () => (await state(page)).draft!.status).toBe('paused');
  const paused = (await state(page)).draft!;
  expect(paused.idlePausedAt).toBe(last + 900000);
  expect(paused.elapsedSeconds).toBe(Math.floor((last + 900000 - now) / 1000));
  expect(paused.exercises[0].sets[0].weight).toBe(24.5);
  await page.setViewportSize({ width: 320, height: 700 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await notice.screenshot({ path: info.outputPath('pausa-15-minutos.png') });
  await page.clock.fastForward(2 * 3600000);
  await notice.getByRole('button', { name: 'Seguir entrenando', exact: true }).click();
  await expect.poll(async () => (await state(page)).draft!.status).toBe('active');
  expect((await state(page)).draft!.elapsedSeconds).toBe(paused.elapsedSeconds);
  await page.clock.fastForward(5 * 60000);
  await page.getByRole('button', { name: 'Pausar', exact: true }).click();
  await expect.poll(async () => (await state(page)).draft!.status).toBe('paused');
  const manual = (await state(page)).draft!;
  expect(manual.idlePausedAt).toBeUndefined();
  await page.clock.fastForward(3600000);
  await expect(notice).toHaveCount(0);
  expect((await state(page)).draft!.elapsedSeconds).toBe(manual.elapsedSeconds);
});

test('reapertura tardía offline conserva pausa y respaldo; permite revisar y terminar', async ({
  page,
  context,
}) => {
  const now = Date.now(),
    data = protocolFixture(now),
    s = data.draft!;
  data.sessions = [];
  s.startedAt = new Date(now - 130 * 60000).toISOString();
  s.runningSince = now - 130 * 60000;
  s.lastActivityAt = now - 120 * 60000;
  s.exercises[0].sets[0] = { ...s.exercises[0].sets[0], weight: 24.5, reps: 10, completed: true };
  const cutoff = s.lastActivityAt + 900000;
  await load(page, data);
  await expect.poll(async () => (await state(page)).draft!.status).toBe('paused');
  expect((await state(page)).draft!.elapsedSeconds).toBe(25 * 60);
  await page.evaluate(async () => await navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  const notice = page.getByRole('region', { name: 'Sesión pausada por inactividad' });
  await expect(notice).toBeVisible();
  await nav(page, 'Perfil');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar respaldo', exact: true }).click();
  const backup = JSON.parse(await readFile((await (await download).path())!, 'utf8'));
  expect(backup.draft.idlePausedAt).toBe(cutoff);
  page.once('dialog', (d) => d.accept());
  await page.getByLabel('Importar respaldo', { exact: true }).setInputFiles({
    name: 'paused.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup)),
  });
  await notice.getByRole('button', { name: 'Revisar y terminar', exact: true }).click();
  await expect(page.getByRole('form', { name: 'Corregir tiempo de entrenamiento' })).toBeVisible();
  await page.getByLabel('Duración real (minutos)', { exact: true }).fill('20');
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Confirmar tiempo y finalizar', exact: true }).click();
  await expect.poll(async () => (await state(page)).sessions.length).toBe(1);
  const saved = (await state(page)).sessions[0];
  expect(saved.elapsedSeconds).toBe(1200);
  expect(saved.idlePausedAt).toBeUndefined();
  expect(Math.abs(Date.parse(saved.finishedAt!) - cutoff)).toBeLessThan(1000);
  expect(saved.exercises).toEqual(s.exercises);
  expect((await state(page)).draft).toBeNull();
  await page.reload();
  await expect(notice).toHaveCount(0);
});
