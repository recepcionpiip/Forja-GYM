import { expect, test, type Page } from '@playwright/test';
import { MUSCLES, MUSCLE_LABELS, type AppData } from '../src/domain/types';

async function readState(page: Page): Promise<AppData | undefined> {
  return page.evaluate(
    () =>
      new Promise<AppData | undefined>((resolve, reject) => {
        const request = indexedDB.open('forja-gym', 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const get = db.transaction('state', 'readonly').objectStore('state').get('app');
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

async function navigate(page: Page, name: string) {
  await page.getByRole('navigation').getByRole('button', { name, exact: true }).click();
}

test('editar prioridad y disponibilidad conserva el plan hasta regenerar una versión visible', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: 'Crear mi perfil', exact: true }).click();
  await page.getByRole('textbox', { name: 'Nombre', exact: true }).fill('Alex de prueba');
  await page.getByRole('spinbutton', { name: 'Edad', exact: true }).fill('30');
  await page.getByRole('spinbutton', { name: 'Altura (cm)', exact: true }).fill('175');
  await page.getByRole('spinbutton', { name: 'Peso inicial (kg)', exact: true }).fill('75');
  await page.getByRole('spinbutton', { name: 'Peso actual (kg)', exact: true }).fill('75');
  for (const name of ['Mancuernas', 'Banco', 'Poleas', 'Máquinas']) {
    await page.getByRole('checkbox', { name, exact: true }).check();
  }
  await expect(page.getByRole('button', { name: 'Todo el cuerpo', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: 'Guardar perfil', exact: true }).click();
  await expect.poll(async () => (await readState(page))?.plans.length).toBe(1);
  const original = (await readState(page))!.plans[0];
  expect(original.profileSnapshot).toMatchObject({
    level: 'beginner',
    days: 3,
    minutes: 45,
    priorities: [],
  });

  await navigate(page, 'Perfil');
  await page.getByRole('button', { name: 'Editar perfil', exact: true }).click();
  await page
    .getByRole('combobox', { name: 'Experiencia en gimnasio', exact: true })
    .selectOption('intermediate');
  await page
    .getByRole('combobox', { name: 'Días disponibles por semana', exact: true })
    .selectOption('5');
  await page
    .getByRole('combobox', { name: 'Minutos por entrenamiento', exact: true })
    .selectOption('90');
  await page.getByRole('button', { name: 'Piernas y glúteos', exact: true }).click();
  for (const name of ['Cuádriceps', 'Femorales', 'Glúteos', 'Gemelos']) {
    await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  }
  await page.getByRole('button', { name: 'Todo el cuerpo', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Cuádriceps', exact: true })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await page.getByRole('button', { name: 'Piernas y glúteos', exact: true }).click();
  await page.getByRole('button', { name: 'Abdominales', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Abdominales', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(
    page.getByRole('button', { name: 'Piernas y glúteos', exact: true }),
  ).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Abdominales', exact: true }).click();
  await page.getByRole('button', { name: 'Guardar cambios', exact: true }).click();
  await expect.poll(async () => (await readState(page))?.profile?.level).toBe('intermediate');
  let state = (await readState(page))!;
  expect(state.profile?.priorities).toEqual(['cuadriceps', 'femorales', 'gluteos', 'gemelos']);
  expect(state.plans).toEqual([original]);

  await navigate(page, 'Rutinas');
  const notice = page.getByRole('heading', { name: 'Aplicá tu perfil actualizado', exact: true });
  await expect(notice).toBeVisible();
  const snapshot = page.getByRole('region', { name: 'Perfil usado por este plan', exact: true });
  await expect(snapshot).toContainText('Principiante');
  await expect(snapshot).toContainText('3 días / semana');
  await expect(snapshot).toContainText('45 min');
  await expect(snapshot).toContainText('Todo el cuerpo');
  await expect(
    page.getByRole('button', { name: 'Empezar sesión', exact: true }).first(),
  ).toBeDisabled();
  await page.reload();
  await navigate(page, 'Rutinas');
  await expect(notice).toBeVisible();
  expect((await readState(page))?.profile?.priorities).toEqual([
    'cuadriceps',
    'femorales',
    'gluteos',
    'gemelos',
  ]);

  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Actualizar rutina con mi perfil', exact: true }).click();
  await expect.poll(async () => (await readState(page))?.plans.length).toBe(2);
  state = (await readState(page))!;
  const active = state.plans.find((plan) => plan.id === state.activePlanId)!;
  expect(active.id).not.toBe(original.id);
  expect(active.profileSnapshot).toMatchObject({
    level: 'intermediate',
    days: 5,
    minutes: 90,
    priorities: ['cuadriceps', 'femorales', 'gluteos', 'gemelos'],
  });
  expect(state.plans.find((plan) => plan.id === original.id)).toEqual(original);
  await expect(notice).toHaveCount(0);
  await expect(
    page.getByRole('heading', { name: `Estructura actual: ${active.split}`, exact: true }),
  ).toBeFocused();
  await expect(snapshot).toContainText('Intermedio');
  await expect(snapshot).toContainText('5 días / semana');
  await expect(snapshot).toContainText('90 min');
  await expect(snapshot).toContainText('Piernas y glúteos');
  await expect(
    page.getByRole('heading', { name: 'Versiones anteriores', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Empezar sesión', exact: true }).first(),
  ).toBeEnabled();
  const firstStrengthDay = active.days.find((day) => day.kind === 'strength')!;
  const firstDayToggle = page
    .getByRole('button', { name: `Ver ${firstStrengthDay.name}`, exact: true })
    .first();
  await expect(firstDayToggle).toHaveAttribute('aria-expanded', 'true');
  await firstDayToggle.click();
  await expect(firstDayToggle).toHaveAttribute('aria-expanded', 'false');
  await firstDayToggle.click();
  await expect(firstDayToggle).toHaveAttribute('aria-expanded', 'true');

  const focusedDays = active.days.filter((day) => day.focus?.length);
  expect(focusedDays.length).toBeGreaterThan(0);
  await expect(page.locator('.day-focus progress')).toHaveCount(
    focusedDays.reduce((total, day) => total + day.focus!.length, 0),
  );
  for (const day of focusedDays)
    for (const focus of day.focus!) {
      await expect(
        page
          .getByRole('progressbar', {
            name: `${focus.name}: ${focus.exerciseIds.length} de ${focus.targetExercises} ejercicios`,
            exact: true,
          })
          .first(),
      ).toBeVisible();
    }
  const table = page.getByRole('table', {
    name: 'Series planificadas por músculo y semana',
    exact: true,
  });
  await expect(table.getByRole('rowheader')).toHaveText(
    MUSCLES.map((muscle) => MUSCLE_LABELS[muscle]),
  );
  await expect(table.getByRole('row')).toHaveCount(MUSCLES.length + 1);
  await expect(
    table.getByRole('columnheader', { name: 'Indirectas ×0,5', exact: true }),
  ).toBeVisible();
  let totalWork = 0;
  for (const muscle of MUSCLES) {
    const cells = await table
      .locator(`tr[data-muscle="${muscle}"]`)
      .getByRole('cell')
      .allTextContents();
    const [direct, indirect, total] = cells.map((value) => Number(value.trim().replace(',', '.')));
    expect(direct).toBeGreaterThanOrEqual(0);
    expect(indirect).toBeGreaterThanOrEqual(0);
    expect(total).toBeCloseTo(direct + indirect, 5);
    totalWork += total;
  }
  expect(totalWork).toBeGreaterThan(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
    ),
  ).toBe(true);
  await table.screenshot({ path: testInfo.outputPath('desglose-semanal-mobile.png') });
  await page.screenshot({
    path: testInfo.outputPath('rutinas-actualizadas-mobile.png'),
    fullPage: true,
    scale: 'css',
  });
  await page.reload();
  await navigate(page, 'Rutinas');
  await expect(notice).toHaveCount(0);
  await expect(snapshot).toContainText('Piernas y glúteos');
  expect((await readState(page))?.plans).toHaveLength(2);
  expect(errors).toEqual([]);
});
