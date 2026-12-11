import { expect, test, type Page } from '@playwright/test';
import { protocolFixture } from '../src/test-fixtures/protocols';

async function seed(page: Page, recent = false, pain = false) {
  const data = protocolFixture();
  data.draft = null;
  if (pain) data.sessions[0].discomfort = 'Molestia anterior';
  if (recent)
    data.sessions.forEach((s) => {
      s.finishedAt = new Date(Date.now() - 3600000).toISOString();
    });
  await page.goto('/');
  await page.getByRole('navigation').getByRole('button', { name: 'Perfil', exact: true }).click();
  page.once('dialog', (d) => d.accept());
  await page.getByLabel('Importar respaldo', { exact: true }).setInputFiles({
    name: 'recovery-test.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await expect(page.getByText('Respaldo importado correctamente.')).toBeVisible();
  await page.getByRole('navigation').getByRole('button', { name: 'Inicio', exact: true }).click();
  await page.getByRole('button', { name: 'Empezar sesión', exact: true }).click();
}

test('cansancio permite elegir entrenar; síntomas y volver a descansar no crean una sesión', async ({
  page,
}) => {
  await seed(page);
  await page.getByRole('button', { name: /Muy cansado/ }).click();
  await expect(
    page.getByRole('button', { name: 'Entrenar igual, con menos series', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: /Tengo dolor o malestar/ }).click();
  await expect(
    page.getByRole('button', { name: 'Entrenar igual, con menos series', exact: true }),
  ).toHaveCount(0);
  await page.getByRole('button', { name: 'Volver y recuperar', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Continuar entrenamiento', exact: true }),
  ).toHaveCount(0);
  await page.getByRole('button', { name: 'Empezar sesión', exact: true }).click();
  await page.getByRole('button', { name: /Muy cansado/ }).click();
  await page.getByRole('button', { name: 'Entrenar igual, con menos series', exact: true }).click();
  await expect(page.getByText(/Elegiste entrenar pese a la recomendación/)).toBeVisible();
  await expect(page.locator('.workout-exercise')).toHaveCount(2);
  await expect(page.getByRole('button', { name: /Completar serie 2/ })).toHaveCount(0);
});

test('revisa molestias anteriores, elige todas las series y continúa offline', async ({
  page,
  context,
}) => {
  await seed(page, true, true);
  const full = page.getByRole('button', {
    name: 'Entrenar con todas las series del plan',
    exact: true,
  });
  await expect(full).toBeDisabled();
  await page
    .getByLabel('Revisé las molestias anteriores y ahora no tengo dolor ni malestar')
    .check();
  await full.click();
  await expect(page.getByText(/Sesión con todas las series del plan/)).toBeVisible();
  await expect(page.getByRole('button', { name: /Completar serie 3/ })).toHaveCount(2);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Continuar entrenamiento', exact: true }).click();
  await expect(page.getByText(/Sesión con todas las series del plan/)).toBeVisible();
  await expect(page.getByRole('button', { name: /Completar serie 3/ })).toHaveCount(2);
});

test('recupera todas las series en un borrador reducido sin perder los datos ingresados', async ({
  page,
}) => {
  await seed(page);
  await page.getByRole('button', { name: /Muy cansado/ }).click();
  await page.getByRole('button', { name: 'Entrenar igual, con menos series', exact: true }).click();
  const weight = page.getByRole('spinbutton', {
    name: 'Press de pecho en máquina, serie 1, peso en kg',
    exact: true,
  });
  await weight.fill('20');
  await weight.blur();
  await page.getByRole('button', { name: 'Usar todas las series del plan', exact: true }).click();
  await expect(page.getByText(/Sesión con todas las series del plan/)).toBeVisible();
  await expect(weight).toHaveValue('20');
  await expect(page.getByRole('button', { name: /Completar serie 3/ })).toHaveCount(2);
});

test('bloqueo por trabajo reciente permite continuar y conserva la elección offline', async ({
  page,
  context,
}) => {
  await seed(page, true);
  await expect(page.getByText(/No queda trabajo de fuerza compatible/)).toBeVisible();
  await page.getByRole('button', { name: 'Entrenar igual, con menos series', exact: true }).click();
  await expect(page.getByText(/Elegiste entrenar pese a la recomendación/)).toBeVisible();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Continuar entrenamiento', exact: true }).click();
  await expect(page.getByText(/Elegiste entrenar pese a la recomendación/)).toBeVisible();
  await expect(
    page.getByRole('spinbutton', { name: 'Press de pecho en máquina, serie 1, RIR', exact: true }),
  ).toHaveValue('4');
});
