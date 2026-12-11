import { chromium, devices, expect } from '@playwright/test';
import { mkdir, readdir } from 'node:fs/promises';
// Smoke test portable para raíz o subruta de GitHub Pages. No crea datos personales.
const url = process.env.FORJA_TEST_URL || 'http://127.0.0.1:4173/';
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  const logo = page.locator('.brand img');
  await expect(logo).toHaveAttribute('src', /\/assets\/brand-[^/]+\.svg$/);
  const logoUrl = new URL(await logo.getAttribute('src'), url).href;
  expect(await (await context.request.get(logoUrl)).text()).toContain('#80b2ff');
  expect(new URL(await page.locator('link[rel="icon"]').getAttribute('href'), url).href).toBe(
    logoUrl,
  );
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', /-blue\.png$/);
  await expect(page.getByRole('button', { name: 'Crear mi perfil', exact: true })).toBeVisible();
  const registration = await page.evaluate(async () => {
    const sw = await navigator.serviceWorker.ready;
    return { scope: sw.scope, manifest: document.querySelector('link[rel="manifest"]').href };
  });
  expect(registration.scope).toBe(url);
  const manifest = await (await context.request.get(registration.manifest)).json();
  expect(manifest.display).toBe('standalone');
  for (const icon of manifest.icons) {
    expect(icon.src).toMatch(/-blue\.png$/);
    const response = await context.request.get(new URL(icon.src, registration.manifest).href);
    expect(response.ok()).toBe(true);
    expect(response.headers()['content-type']).toContain('image/png');
  }
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('navigation')).toBeVisible();
  expect(
    await logo.evaluate(async (el) => {
      await el.decode();
      return el.naturalWidth;
    }),
  ).toBeGreaterThan(0);
  await page
    .getByRole('navigation')
    .getByRole('button', { name: 'Ejercicios', exact: true })
    .click();
  await expect(page.locator('.exercise-card')).toHaveCount(70);
  const offlineImages = await page
    .locator('.exercise-illustration')
    .evaluateAll(async (elements) => {
      const urls = [...new Set(elements.map((el) => el.src))];
      return Promise.all(
        urls.map(async (src) => {
          const image = new Image();
          image.src = src;
          await image.decode();
          return image.naturalWidth;
        }),
      );
    });
  expect(offlineImages).toHaveLength(69);
  expect(offlineImages.every((width) => width > 0)).toBe(true);
  const stretchFiles = (await readdir('public/stretch-art')).filter((name) =>
    name.endsWith('.webp'),
  );
  expect(stretchFiles).toHaveLength(12);
  const offlineStretches = await page.evaluate(
    async (urls) =>
      Promise.all(
        urls.map(async (src) => {
          const image = new Image();
          image.src = src;
          await image.decode();
          return image.naturalWidth;
        }),
      ),
    stretchFiles.map((name) => new URL(`stretch-art/${name}`, url).href),
  );
  expect(offlineStretches.every((width) => width > 0)).toBe(true);
  await context.setOffline(false);
  if (process.env.FORJA_EXPECT_VERSION) {
    await page.getByRole('navigation').getByRole('button', { name: 'Perfil', exact: true }).click();
    await expect(
      page
        .locator('.app-update .installed-version')
        .filter({ hasText: `Versión ${process.env.FORJA_EXPECT_VERSION}` }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Actualizar versión de la app', exact: true }).click();
    await expect(page.locator('.app-update')).toContainText(
      'Ya tenés la última versión de la app.',
    );
  }
  await page.getByRole('navigation').getByRole('button', { name: 'Inicio', exact: true }).click();
  await mkdir('artifacts', { recursive: true });
  await page.screenshot({ path: 'artifacts/forja-iphone.png', fullPage: true });
  await page.setViewportSize({ width: 320, height: 700 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({ path: 'artifacts/forja-desktop.png', fullPage: true });
  expect(errors).toEqual([]);
  console.log(
    `PWA verificada en ${url}: manifest, PNG, scope, offline, 70 ejercicios con 69 imágenes y 12 estiramientos ilustrados, viewport 320px.`,
  );
  await context.close();
} finally {
  await browser.close();
}
