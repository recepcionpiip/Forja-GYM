import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import type { AppData, Plan, Profile, Session, TrainingMethod } from '../src/domain/types';

const EXERCISE = 'Press de pecho en máquina';
const HOUR = 60 * 60 * 1000;

// Explicitly synthetic test data. Importing through the real backup UI exercises
// validation and persistence; these training records are never user evidence.
function methodFixture(level: Profile['level'] = 'intermediate'): AppData {
  const now = Date.now();
  const stamp = (hoursAgo: number) => new Date(now - hoursAgo * HOUR).toISOString();
  const profile: Profile = {
    id: 'method-test-profile',
    name: 'Persona ficticia de prueba',
    age: 30,
    height: 175,
    initialWeight: 75,
    currentWeight: 75,
    level,
    days: 1,
    minutes: 90,
    goal: 'muscle',
    equipment: ['bodyweight', 'machine'],
    limitations: [],
    limitationNotes: '',
    professionalClearance: false,
    priorities: [],
    preferredSplit: 'auto',
    updatedAt: stamp(300),
  };
  const prescription = {
    exerciseId: 'chest-press',
    sets: 3,
    repsMin: 8,
    repsMax: 12,
    rir: 2,
    restSeconds: 90,
  };
  const plan: Plan = {
    id: 'method-test-plan',
    name: 'Fixture: ejercicio aislado para métodos',
    split: 'Prueba controlada',
    profileSnapshot: { ...profile },
    createdAt: stamp(300),
    reviewAt: stamp(-300),
    deload: false,
    warnings: [],
    rationale: ['Datos ficticios exclusivos de la prueba automatizada.'],
    days: [
      {
        id: 'method-test-day',
        name: 'Sesión de prueba de métodos',
        kind: 'strength',
        weekday: 0,
        exercises: [{ ...prescription }],
        estimatedMinutes: 15,
        note: 'Fixture sintético de pruebas.',
      },
    ],
  };
  const sessions: Session[] = [144, 72].map((hoursAgo, index) => ({
    id: `method-test-history-${index}`,
    planId: plan.id,
    dayId: plan.days[0].id,
    name: 'Exposición ficticia de prueba',
    startedAt: stamp(hoursAgo + 1),
    finishedAt: stamp(hoursAgo),
    status: 'finished',
    elapsedSeconds: 900,
    difficulty: 6,
    discomfort: '',
    readiness: 'good',
    exercises: [
      {
        exerciseId: 'chest-press',
        exerciseName: EXERCISE,
        prescription: { ...prescription },
        sets: Array.from({ length: 3 }, (_, setIndex) => ({
          id: `past-${index}-${setIndex}`,
          weight: 20,
          reps: 10,
          rir: 3,
          completed: true,
          technique: true,
          pain: false,
        })),
      },
    ],
  }));
  return {
    schemaVersion: 1,
    profile,
    plans: [plan],
    activePlanId: plan.id,
    sessions,
    draft: null,
    measurements: [],
    cardio: [],
    updatedAt: stamp(0),
  };
}

async function readState(page: Page): Promise<AppData> {
  return page.evaluate(
    () =>
      new Promise<AppData>((resolve, reject) => {
        const open = indexedDB.open('forja-gym', 1);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const request = db.transaction('state', 'readonly').objectStore('state').get('app');
          request.onsuccess = () => {
            resolve(request.result as AppData);
            db.close();
          };
          request.onerror = () => {
            reject(request.error);
            db.close();
          };
        };
      }),
  );
}

async function navigate(page: Page, name: string) {
  await page.getByRole('navigation').getByRole('button', { name, exact: true }).click();
}

async function openFixtureSession(page: Page, level: Profile['level'] = 'intermediate') {
  await page.goto('/');
  await navigate(page, 'Perfil');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByLabel('Importar respaldo', { exact: true }).setInputFiles({
    name: 'fixture-metodos-datos-ficticios.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(methodFixture(level))),
  });
  await expect.poll(async () => (await readState(page))?.profile?.id).toBe('method-test-profile');
  await navigate(page, 'Rutinas');
  await expect(
    page.getByRole('heading', { name: 'Distintas formas de hacer las series', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Empezar sesión', exact: true }).click();
  await page.getByRole('button', { name: 'Comenzar entrenamiento', exact: true }).click();
  await openMethodOptions(page);
  await expect(
    page.getByRole('combobox', { name: `Método para ${EXERCISE}`, exact: true }),
  ).toHaveValue('standard');
}

async function chooseAndApply(page: Page, method: TrainingMethod) {
  await openMethodOptions(page);
  await page
    .getByRole('combobox', { name: `Método para ${EXERCISE}`, exact: true })
    .selectOption(method);
  const apply = page.getByRole('button', { name: 'Aplicar método', exact: true });
  await expect(apply).toBeEnabled();
  await apply.click();
  await expect
    .poll(async () => (await readState(page)).draft?.exercises[0].prescription.method ?? 'standard')
    .toBe(method);
}

async function openMethodOptions(page: Page) {
  const details = page.locator('.method-selector').first();
  if ((await details.getAttribute('open')) === null)
    await details.locator(':scope > summary').click();
}

async function recordSet(page: Page, number: number, reps: string) {
  await page
    .getByRole('spinbutton', { name: `${EXERCISE}, serie ${number}, peso en kg`, exact: true })
    .fill('8');
  await page
    .getByRole('spinbutton', { name: `${EXERCISE}, serie ${number}, repeticiones`, exact: true })
    .fill(reps);
  await page
    .locator('.workout-set')
    .nth(number - 1)
    .getByRole('checkbox', { name: 'Buena técnica', exact: true })
    .check();
  await page
    .getByRole('button', { name: `Completar serie ${number} de ${EXERCISE}`, exact: true })
    .click();
  await expect
    .poll(async () => (await readState(page)).draft?.exercises[0].sets[number - 1].completed)
    .toBe(true);
}

async function assertNoOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
    ),
  ).toBe(true);
}

test('escalera explícita: metas, descanso, pausa, persistencia offline y respaldo', async ({
  page,
  context,
}, testInfo) => {
  await openFixtureSession(page);
  await openMethodOptions(page);
  await page
    .getByRole('combobox', { name: `Método para ${EXERCISE}`, exact: true })
    .selectOption('ladder');
  expect((await readState(page)).draft?.exercises[0].prescription.method ?? 'standard').toBe(
    'standard',
  );
  await page.getByRole('button', { name: 'Aplicar método', exact: true }).click();
  await expect
    .poll(async () => (await readState(page)).draft?.exercises[0].prescription.method)
    .toBe('ladder');
  let state = await readState(page);
  const entry = state.draft!.exercises[0];
  expect(entry.sets).toHaveLength(5);
  expect(entry.basePrescription?.sets).toBe(3);
  expect(
    entry.sets.every(
      (set) => set.weight === 0 && set.reps === 0 && !set.completed && !set.technique,
    ),
  ).toBe(true);
  await expect(page.locator('.workout-set').first().locator('.set-target')).toContainText(
    'Meta: 3 rep',
  );
  await expect(page.locator('.workout-set').first().locator('.set-target')).toContainText(
    'descanso 15s',
  );
  await expect(page.locator('.workout-set').last().locator('.set-target')).toContainText(
    'Meta: 7 rep',
  );
  await expect(page.locator('.workout-set').last().locator('.set-target')).toContainText(
    'descanso 90s',
  );
  await expect(page.getByRole('button', { name: 'Agregar serie', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Quitar última', exact: true })).toBeDisabled();
  await expect(
    page.getByRole('button', { name: `Cambiar ejercicio: ${EXERCISE}`, exact: true }),
  ).toBeDisabled();
  await expect(page.locator('.previous-performance')).toContainText('Series tradicionales');
  await assertNoOverflow(page);
  await page.screenshot({ path: testInfo.outputPath('escalera-mobile.png'), fullPage: true });

  await recordSet(page, 1, '3');
  const deadline = (await readState(page)).draft!.restEndsAt!;
  const remaining = deadline - (await page.evaluate(() => Date.now()));
  expect(remaining).toBeGreaterThan(0);
  expect(remaining).toBeLessThanOrEqual(15_000);
  await page
    .getByRole('combobox', { name: `Método para ${EXERCISE}`, exact: true })
    .selectOption('standard');
  await expect(page.getByRole('button', { name: 'Aplicar método', exact: true })).toBeDisabled();
  await expect(
    page.getByText('Ya ingresaste datos en este ejercicio.', { exact: false }),
  ).toBeVisible();

  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Continuar entrenamiento', exact: true }).click();
  state = await readState(page);
  expect(state.draft?.restEndsAt).toBe(deadline);
  expect(state.draft?.exercises[0].prescription.method).toBe('ladder');
  await expect(page.getByRole('complementary', { name: 'Cronómetro de descanso' })).toBeVisible();
  await expect(
    page.getByRole('button', { name: `Desmarcar serie 1 de ${EXERCISE}`, exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Pausar', exact: true }).click();
  await expect.poll(async () => (await readState(page)).draft?.status).toBe('paused');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Continuar entrenamiento', exact: true }).click();
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await recordSet(page, 2, '4');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Finalizar y guardar', exact: true }).click();
  await expect.poll(async () => (await readState(page)).sessions.length).toBe(3);
  state = await readState(page);
  expect(state.draft).toBeNull();
  expect(state.sessions[2].exercises[0].prescription.method).toBe('ladder');
  expect(state.sessions[2].exercises[0].sets.filter((set) => set.completed)).toHaveLength(2);

  await navigate(page, 'Perfil');
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar respaldo', exact: true }).click();
  const download = await downloadEvent;
  const backup = JSON.parse(await readFile((await download.path())!, 'utf8')) as AppData;
  expect(backup.sessions[2].exercises[0].prescription.method).toBe('ladder');
  expect(backup.sessions[2].exercises[0].basePrescription?.sets).toBe(3);
  await context.setOffline(false);
});

test('Bilbo adaptado reemplaza la primera serie y usa 180 segundos de descanso', async ({
  page,
}, testInfo) => {
  await openFixtureSession(page);
  await chooseAndApply(page, 'bilbo');
  await expect(page.locator('.workout-set')).toHaveCount(3);
  await expect(page.locator('.workout-set').first().locator('.set-target')).toContainText(
    'Serie larga',
  );
  await expect(page.locator('.workout-set').first().locator('.set-target')).toContainText(
    '15–50 rep',
  );
  await expect(page.locator('.workout-set').first().locator('.set-target')).toContainText(
    'descanso 180s',
  );
  await expect(page.locator('.workout-set').nth(1).locator('.set-target')).toContainText(
    '8–12 rep',
  );
  await expect(page.locator('.workout-set').nth(1).locator('.set-target')).toContainText(
    'descanso 90s',
  );
  await page
    .getByRole('combobox', { name: `Método para ${EXERCISE}`, exact: true })
    .selectOption('ladder');
  await expect(page.getByRole('button', { name: 'Aplicar método', exact: true })).toBeDisabled();
  await chooseAndApply(page, 'standard');
  expect((await readState(page)).draft?.exercises[0].basePrescription).toBeUndefined();
  await chooseAndApply(page, 'bilbo');
  await assertNoOverflow(page);
  await page.screenshot({ path: testInfo.outputPath('bilbo-mobile.png'), fullPage: true });
  await recordSet(page, 1, '20');
  const remaining =
    (await readState(page)).draft!.restEndsAt! - (await page.evaluate(() => Date.now()));
  expect(remaining).toBeGreaterThan(170_000);
  expect(remaining).toBeLessThanOrEqual(180_000);
  expect((await readState(page)).draft?.exercises[0].sets[1].weight).toBe(0);
  expect((await readState(page)).draft?.exercises[0].sets[1].reps).toBe(0);
});

test('los métodos especiales explican el bloqueo para principiantes', async ({ page }) => {
  await openFixtureSession(page, 'beginner');
  await openMethodOptions(page);
  await page
    .getByRole('combobox', { name: `Método para ${EXERCISE}`, exact: true })
    .selectOption('ladder');
  await expect(page.getByRole('button', { name: 'Aplicar método', exact: true })).toBeDisabled();
  await expect(
    page.getByText(
      'En la etapa inicial se priorizan series tradicionales y aprendizaje de técnica.',
      { exact: true },
    ),
  ).toBeVisible();
  expect((await readState(page)).draft?.exercises[0].prescription.method ?? 'standard').toBe(
    'standard',
  );
  await assertNoOverflow(page);
});
