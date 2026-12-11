import { expect, test, type Page } from '@playwright/test';
import { protocolFixture } from '../src/test-fixtures/protocols';
import { stretches } from '../src/domain/stretching';

const nav = (page: Page, name: string) =>
  page.getByRole('navigation').getByRole('button', { name, exact: true }).click();
async function seed(page: Page) {
  await page.goto('/');
  await nav(page, 'Perfil');
  page.once('dialog', (d) => d.accept());
  await page.getByLabel('Importar respaldo', { exact: true }).setInputFiles({
    name: 'stretch-test.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(protocolFixture())),
  });
  await expect(page.getByText('Respaldo importado correctamente.')).toBeVisible();
}

test('cierre del día con guía accesible, imagen offline y sin desbordar en móvil', async ({
  page,
  context,
}, info) => {
  await seed(page);
  await nav(page, 'Rutinas');
  const card = page.getByRole('region', { name: 'Estiramientos del día' }).first();
  await card.locator('summary').click();
  await expect(card).toContainText('min adicionales');
  await expect(card.getByRole('button', { name: /Ver estiramiento: Bíceps/ })).toHaveCount(0);
  const trigger = card.getByRole('button', {
    name: 'Ver estiramiento: Pecho en marco de puerta',
    exact: true,
  });
  await trigger.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('20–30 s por lado · 1 vuelta');
  await expect
    .poll(() =>
      dialog.locator('img').evaluate(async (img) => {
        await (img as HTMLImageElement).decode();
        return (img as HTMLImageElement).naturalWidth;
      }),
    )
    .toBeGreaterThan(0);
  await page.setViewportSize({ width: 320, height: 700 });
  const close = dialog.getByRole('button', { name: /Cerrar/ });
  const box = await close.boundingBox();
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height).toBeLessThan(700);
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await page.screenshot({ path: info.outputPath('estiramiento-guia.png') });
  await close.click();
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.screenshot({ path: info.outputPath('estiramientos-dia.png') });
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await nav(page, 'Rutinas');
  await card.locator('summary').click();
  await trigger.click();
  const widths = await page.evaluate(
    async (ids) =>
      Promise.all(
        ids.map(async (id) => {
          const img = new Image();
          img.src = `stretch-art/${id}.webp`;
          await img.decode();
          return img.naturalWidth;
        }),
      ),
    stretches.map((s) => s.id),
  );
  expect(widths).toHaveLength(12);
  expect(widths.every((w) => w > 0)).toBe(true);
});

test('sesión elige sólo músculos realizados y retira las guías al registrar molestias', async ({
  page,
}) => {
  await seed(page);
  await nav(page, 'Inicio');
  await page.getByRole('button', { name: 'Continuar entrenamiento', exact: true }).click();
  const stretch = page.getByRole('region', { name: 'Estiramientos del día' });
  await stretch.locator('summary').click();
  await expect(stretch).toContainText('Al completar series');
  const exercise = page.locator('.workout-exercise').first();
  await exercise
    .getByRole('spinbutton', {
      name: 'Press de pecho en máquina, serie 1, peso en kg',
      exact: true,
    })
    .fill('20');
  await exercise
    .getByRole('spinbutton', {
      name: 'Press de pecho en máquina, serie 1, repeticiones',
      exact: true,
    })
    .fill('10');
  await exercise
    .getByRole('button', { name: 'Completar serie 1 de Press de pecho en máquina', exact: true })
    .click();
  await page.getByRole('button', { name: 'Cerrar cronómetro de descanso', exact: true }).click();
  await expect(stretch.getByRole('button', { name: /Ver estiramiento:/ })).toHaveCount(1);
  await expect(stretch).toContainText('Pecho en marco de puerta');
  await exercise.getByLabel('Sentí molestia', { exact: true }).nth(1).check();
  await expect(stretch).toContainText('Registraste molestias');
  await expect(stretch.getByRole('button', { name: /Ver estiramiento:/ })).toHaveCount(0);
  await exercise.getByLabel('Sentí molestia', { exact: true }).nth(1).uncheck();
  await expect(stretch.getByRole('button', { name: /Ver estiramiento:/ })).toHaveCount(1);
  await expect(exercise.locator('.exercise-progress')).toHaveText('En curso · 1/3 series');
});
