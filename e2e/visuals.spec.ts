import { test, expect, type Page } from '@playwright/test';
import { protocolFixture } from '../src/test-fixtures/protocols';

async function nav(page: Page, name: string) {
  await page.getByRole('navigation').getByRole('button', { name, exact: true }).click();
}
async function noOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
    ),
  ).toBe(true);
}

test('guías visuales: catálogo completo, ampliación, músculos y navegación offline', async ({
  page,
  context,
}, info) => {
  const errors: string[] = [];
  const external: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (request) => {
    if (!request.url().startsWith('http://127.0.0.1:4173/')) external.push(request.url());
  });
  await page.goto('/');
  await nav(page, 'Ejercicios');
  await expect(page.locator('.exercise-card .exercise-illustration')).toHaveCount(69);
  await expect(page.locator('.visual-unavailable')).toHaveCount(0);
  await page.getByRole('searchbox', { name: 'Buscar ejercicios' }).fill('curl martillo');
  await page.locator('.exercise-card').tap();
  const dialog = page.getByRole('dialog');
  await expect(dialog.locator('[data-exercise-guide="hammer-curl"] img')).toBeVisible();
  await expect
    .poll(() =>
      dialog
        .locator('.exercise-illustration')
        .evaluate((el) => (el as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  await expect(dialog).toContainText('Agarre neutro');
  await expect(dialog.getByRole('heading', { name: 'Trabajo principal' })).toBeVisible();
  await expect(dialog.locator('.detail-muscles')).toContainText('Bíceps');
  await expect(dialog.locator('.detail-muscles')).toContainText('Antebrazos');
  await expect(dialog.locator('.body-map')).not.toContainText('series estimadas');
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('guia-martillo-mobile.png') });
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('.exercise-card')).toBeFocused();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await nav(page, 'Ejercicios');
  const offlineImages = await page
    .locator('.exercise-illustration')
    .evaluateAll(async (elements) => {
      const urls = [...new Set(elements.map((el) => (el as HTMLImageElement).src))];
      return Promise.all(
        urls.map(async (src) => {
          const img = new Image();
          img.src = src;
          await img.decode();
          return img.naturalWidth;
        }),
      );
    });
  expect(offlineImages).toHaveLength(68);
  expect(offlineImages.every((width) => width > 0)).toBe(true);
  await page.getByRole('searchbox', { name: 'Buscar ejercicios' }).fill('plancha');
  await page
    .locator('.exercise-card')
    .filter({ has: page.getByRole('heading', { name: 'Plancha de antebrazos', exact: true }) })
    .tap();
  await expect(dialog.locator('[data-exercise-guide="plank"]')).toContainText('Isométrico');
  await expect
    .poll(() =>
      dialog
        .locator('.exercise-illustration')
        .evaluate((el) => (el as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  await page.setViewportSize({ width: 320, height: 700 });
  await noOverflow(page);
  await page.getByRole('button', { name: 'Cerrar ejercicio', exact: true }).tap();
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
});

test('miniaturas en rutina y sesión: foco, cierre y conservación de datos', async ({
  page,
}, info) => {
  await page.goto('/');
  await nav(page, 'Perfil');
  const data = protocolFixture();
  page.once('dialog', (d) => d.accept());
  await page.getByLabel('Importar respaldo', { exact: true }).setInputFiles({
    name: 'visual-fixture.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await expect(page.getByText('Respaldo importado', { exact: false })).toBeVisible();
  await nav(page, 'Rutinas');
  const routineThumb = page.locator('.prescription-list .exercise-thumbnail').first();
  await routineThumb.tap();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar guía', exact: true }).tap();
  await expect(routineThumb).toBeFocused();
  await nav(page, 'Inicio');
  await page.getByRole('button', { name: 'Continuar entrenamiento', exact: true }).click();
  const field = page.getByRole('spinbutton', { name: /serie 1, peso en kg/ }).first();
  await field.fill('22.5');
  const thumb = page.locator('.workout-exercise .exercise-thumbnail').first();
  await thumb.tap();
  await expect(page.getByRole('dialog').locator('.movement-guide')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Cerrar guía', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(thumb).toBeFocused();
  await expect(field).toHaveValue('22.5');
  await expect(page.getByRole('button', { name: 'Pausar', exact: true })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 700 });
  await noOverflow(page);
  await page
    .locator('.workout-exercise')
    .first()
    .screenshot({ path: info.outputPath('miniatura-sesion-mobile.png') });
});

test('ficha de vidrio: cierre fijo fuera de áreas seguras y alternativas con teclado', async ({
  page,
}, info) => {
  await page.goto('/');
  await nav(page, 'Ejercicios');
  await page.getByRole('searchbox', { name: 'Buscar ejercicios' }).fill('sentadilla sin carga');
  const trigger = page.locator('.exercise-card').first();
  await trigger.tap();
  const dialog = page.getByRole('dialog');
  const close = page.getByRole('button', { name: 'Cerrar ejercicio', exact: true });
  // WebKit desktop emulation reports zero safe-area env values. Exercise the same
  // layout variables with explicit iPhone insets, including landscape side insets.
  for (const size of [
    { width: 390, height: 844, top: 59, bottom: 34, side: 0 },
    { width: 320, height: 700, top: 44, bottom: 34, side: 0 },
    { width: 844, height: 390, top: 0, bottom: 21, side: 59 },
  ]) {
    await page.setViewportSize(size);
    await dialog.evaluate((el, insets) => {
      const style = (el as HTMLElement).style;
      style.setProperty('--guide-safe-top', `${insets.top}px`);
      style.setProperty('--guide-safe-bottom', `${insets.bottom}px`);
      style.setProperty('--guide-safe-left', `${insets.side}px`);
      style.setProperty('--guide-safe-right', `${insets.side}px`);
    }, size);
    const box = (await close.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(size.top + 12);
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThanOrEqual(size.side);
    expect(box.x + box.width).toBeLessThanOrEqual(size.width - size.side);
    await dialog.locator('.guide-dialog-inner').evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    expect((await close.boundingBox())!.y).toBeCloseTo(box.y, 1);
    const visible = await close.evaluate((el) => {
      const b = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2));
    });
    expect(visible).toBe(true);
    await noOverflow(page);
    await page.screenshot({ path: info.outputPath(`ficha-vidrio-${size.width}.png`) });
  }
  await close.focus();
  await page.keyboard.press('Tab');
  await expect(dialog.locator('.chip').first()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(close).toBeFocused();
  expect(await dialog.locator('.guide-dialog-inner').evaluate((el) => el.scrollTop)).toBe(0);
  await close.tap();
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await trigger.tap();
  await page.emulateMedia({ contrast: 'more' });
  await expect(dialog).toHaveCSS('backdrop-filter', 'none');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});
