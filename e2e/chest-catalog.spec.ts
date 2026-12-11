import { expect, test } from '@playwright/test';
import { protocolFixture } from '../src/test-fixtures/protocols';

test('cruces en polea: guía, cambio desde aperturas y registro por lado offline', async ({
  page,
  context,
}, info) => {
  const nav = (name: string) =>
    page.getByRole('navigation').getByRole('button', { name, exact: true }).click();
  await page.goto('/');
  await nav('Ejercicios');
  await page.getByRole('searchbox', { name: 'Buscar ejercicios' }).fill('cruces');
  await expect(page.locator('.exercise-card')).toHaveCount(1);
  await page.locator('.exercise-card').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Cruces en polea para pecho');
  await expect(dialog).toContainText('kg por lado');
  await expect
    .poll(() =>
      dialog.locator('img').evaluate(async (img) => {
        await (img as HTMLImageElement).decode();
        return (img as HTMLImageElement).naturalWidth;
      }),
    )
    .toBeGreaterThan(0);
  await page.screenshot({ path: info.outputPath('cruces-guia.png') });
  await dialog.getByRole('button', { name: /Cerrar/ }).click();
  const data = protocolFixture();
  data.profile!.equipment.push('cable');
  const entry = data.draft!.exercises[0];
  entry.exerciseId = 'pec-deck';
  entry.exerciseName = 'Aperturas de pecho en máquina';
  entry.prescription.exerciseId = 'pec-deck';
  data.plans[0].days[0].exercises[0] = { ...entry.prescription };
  await nav('Perfil');
  page.once('dialog', (d) => d.accept());
  await page.getByLabel('Importar respaldo', { exact: true }).setInputFiles({
    name: 'chest-test.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await expect(page.getByText('Respaldo importado correctamente.')).toBeVisible();
  await nav('Inicio');
  await page.getByRole('button', { name: 'Continuar entrenamiento', exact: true }).click();
  const card = page.locator('.workout-exercise').first();
  await card
    .getByRole('button', { name: 'Cambiar ejercicio: Aperturas de pecho en máquina', exact: true })
    .click();
  await card.getByRole('button', { name: 'Usar Cruces en polea para pecho', exact: true }).click();
  await expect(card.locator('.exercise-counting')).toContainText('kg por lado');
  await card
    .getByRole('spinbutton', {
      name: 'Cruces en polea para pecho, serie 1, peso en kg',
      exact: true,
    })
    .fill('5');
  await card
    .getByRole('spinbutton', {
      name: 'Cruces en polea para pecho, serie 1, repeticiones',
      exact: true,
    })
    .fill('12');
  await card
    .getByRole('button', { name: 'Completar serie 1 de Cruces en polea para pecho', exact: true })
    .click();
  await page.getByRole('button', { name: 'Cerrar cronómetro de descanso', exact: true }).click();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Continuar entrenamiento', exact: true }).click();
  await expect(card.locator('.exercise-progress')).toHaveText('En curso · 1/3 series');
  await expect(
    card.getByRole('spinbutton', {
      name: 'Cruces en polea para pecho, serie 1, peso en kg',
      exact: true,
    }),
  ).toHaveValue('5');
  await expect
    .poll(() =>
      card.locator('img').evaluate(async (img) => {
        await (img as HTMLImageElement).decode();
        return (img as HTMLImageElement).naturalWidth;
      }),
    )
    .toBeGreaterThan(0);
});
