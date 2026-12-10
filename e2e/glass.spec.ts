import { expect, test } from '@playwright/test';
import { protocolFixture } from '../src/test-fixtures/protocols';

test('marca azul pese a caché antigua y controles de vidrio accesibles en móvil', async ({
  page,
  context,
}, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  // Reproduce a stale static logo in the real active cache, without touching user data.
  await page.evaluate(async () => {
    const name = (await caches.keys()).find((key) => key.startsWith('forja-'))!;
    const url = new URL('icon.svg', location.href).href;
    const svg = (await (await fetch(url)).text()).replaceAll('#80b2ff', '#c6f65b');
    await (
      await caches.open(name)
    ).put(url, new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } }));
  });
  await page.reload();
  const brand = page.locator('.brand img');
  await expect(brand).toHaveAttribute('src', /\/assets\/brand-[^/]+\.svg$/);
  const brandSrc = await brand.getAttribute('src');
  expect(await page.locator('link[rel="icon"]').getAttribute('href')).toBe(brandSrc);
  const blue = await page.evaluate(async (src) => (await fetch(src!)).text(), brandSrc);
  expect(blue).toContain('#80b2ff');
  expect(blue).not.toContain('#c6f65b');
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', /-blue\.png$/);
  const nav = async (name: string) =>
    page.getByRole('navigation').getByRole('button', { name, exact: true }).click();
  await nav('Perfil');
  page.once('dialog', (d) => d.accept());
  await page.getByLabel('Importar respaldo', { exact: true }).setInputFiles({
    name: 'glass-test.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(protocolFixture())),
  });
  await expect(page.getByText('Respaldo importado correctamente.')).toBeVisible();
  await nav('Inicio');
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    for (const button of await page.getByRole('navigation').getByRole('button').all()) {
      const box = (await button.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
  }
  const resume = page.getByRole('button', { name: 'Continuar entrenamiento', exact: true });
  await page.keyboard.press('Tab');
  await resume.focus();
  expect(await resume.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid');
  await page.screenshot({ path: info.outputPath('glass-inicio.png'), scale: 'css' });
  await nav('Rutinas');
  await page.screenshot({ path: info.outputPath('glass-rutinas.png'), scale: 'css' });
  await nav('Perfil');
  await page.locator('.app-update').scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('glass-perfil.png'), scale: 'css' });
  await nav('Inicio');
  await resume.click();
  const done = page.getByRole('button', { name: /^Completar serie 1 de/ }).first();
  expect((await done.boundingBox())!.width).toBeGreaterThanOrEqual(44);
  expect((await done.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page
    .getByRole('spinbutton', { name: /serie 1, peso en kg/ })
    .first()
    .fill('20');
  await page
    .getByRole('spinbutton', { name: /serie 1, repeticiones/ })
    .first()
    .fill('10');
  await done.click();
  await expect(page.locator('.complete-set.active')).toHaveCount(1);
  await page.getByRole('button', { name: 'Cerrar cronómetro de descanso', exact: true }).click();
  await page
    .locator('.workout-exercise')
    .first()
    .screenshot({ path: info.outputPath('glass-entrenamiento.png'), scale: 'css' });
  await page.setViewportSize({ width: 320, height: 720 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole('button', { name: 'Pausar', exact: true }).click();
  await expect(page.locator('.complete-set').first()).toBeDisabled();
  await nav('Perfil');
  await page.emulateMedia({ contrast: 'more', reducedMotion: 'reduce' });
  const update = page.getByRole('button', { name: 'Actualizar versión de la app', exact: true });
  await expect(update).toHaveCSS('background-image', 'none');
  await expect(update).toHaveCSS('backdrop-filter', 'none');
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.brand img')).toHaveAttribute('src', brandSrc!);
  expect(
    await brand.evaluate(async (el) => {
      await (el as HTMLImageElement).decode();
      return (el as HTMLImageElement).naturalWidth;
    }),
  ).toBeGreaterThan(0);
  expect(await page.evaluate(async (src) => (await fetch(src!)).text(), brandSrc)).toContain(
    '#80b2ff',
  );
  expect(errors).toEqual([]);
});
