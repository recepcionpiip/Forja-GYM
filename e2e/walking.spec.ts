import { expect, test, type Locator, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import type { AppData, Plan, Profile } from '../src/domain/types';

// Synthetic backup exclusively for repeatable UI tests. Actual walk results are
// entered through the UI; production data and network responses are not mocked.
function walkingFixture(date: string, legacy = false): AppData {
  const stamp = new Date().toISOString();
  const profile: Profile = {
    id: 'walking-test-profile',
    name: 'Persona ficticia de prueba',
    age: 30,
    height: 175,
    initialWeight: 75,
    currentWeight: 75,
    level: 'beginner',
    days: 2,
    minutes: 45,
    goal: 'health',
    equipment: ['bodyweight', 'machine'],
    limitations: [],
    limitationNotes: '',
    professionalClearance: false,
    priorities: [],
    preferredSplit: 'auto',
    updatedAt: stamp,
  };
  const plan: Plan = {
    id: 'walking-test-plan',
    name: 'Plan ficticio para probar caminatas',
    split: 'Prueba funcional',
    createdAt: stamp,
    reviewAt: new Date(Date.now() + 42 * 86400000).toISOString(),
    profileSnapshot: { ...profile },
    warnings: [],
    rationale: ['Fixture de prueba automatizada.'],
    deload: false,
    ...(!legacy ? { walkingVersion: 1 as const } : {}),
    days: [
      {
        id: 'walking-strength-day',
        name: 'Fuerza y abdomen de prueba',
        kind: 'strength',
        weekday: 0,
        estimatedMinutes: legacy ? 15 : 25,
        note: 'Día sintético de prueba.',
        exercises: [
          { exerciseId: 'chest-press', sets: 2, repsMin: 8, repsMax: 12, rir: 3, restSeconds: 90 },
          { exerciseId: 'dead-bug', sets: 1, repsMin: 8, repsMax: 12, rir: 3, restSeconds: 60 },
        ],
        ...(!legacy
          ? {
              walk: {
                minutes: 10,
                intensity: 'easy' as const,
                note: 'Caminá a ritmo cómodo al terminar fuerza y abdomen.',
              },
            }
          : {}),
      },
      {
        id: 'walking-recovery-day',
        name: 'Recuperación de prueba',
        kind: 'recovery',
        weekday: 3,
        estimatedMinutes: 15,
        exercises: [],
        note: 'Recuperación activa sin series de fuerza.',
        ...(!legacy
          ? {
              walk: {
                minutes: 15,
                intensity: 'easy' as const,
                note: 'Caminata suave como actividad del día.',
              },
            }
          : {}),
      },
    ],
  };
  return {
    schemaVersion: 1,
    profile,
    plans: [plan],
    activePlanId: plan.id,
    sessions: [],
    draft: null,
    measurements: [],
    cardio: [{ id: 'manual-cardio-test', date, type: 'bike', minutes: 5, intensity: 'easy' }],
    updatedAt: stamp,
  };
}

async function readState(page: Page): Promise<AppData | undefined> {
  return page.evaluate(
    () =>
      new Promise<AppData | undefined>((resolve, reject) => {
        const open = indexedDB.open('forja-gym', 1);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const request = db.transaction('state', 'readonly').objectStore('state').get('app');
          request.onsuccess = () => {
            resolve(request.result as AppData | undefined);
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
async function importFixture(page: Page, legacy = false) {
  await page.goto('/');
  const date = await page.evaluate(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  });
  const fixture = walkingFixture(date, legacy);
  await navigate(page, 'Perfil');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByLabel('Importar respaldo', { exact: true }).setInputFiles({
    name: 'fixture-caminata-datos-ficticios.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(fixture)),
  });
  await expect.poll(async () => (await readState(page))?.profile?.id).toBe(fixture.profile!.id);
  await navigate(page, 'Rutinas');
  return fixture;
}
async function completeWalk(card: Locator, minutes: string, intensity = 'easy') {
  await card
    .getByRole('spinbutton', { name: 'Minutos realizados de caminata', exact: true })
    .fill(minutes);
  await card
    .getByRole('combobox', { name: 'Intensidad real de la caminata', exact: true })
    .selectOption(intensity);
  await card.getByRole('button', { name: 'Completar caminata', exact: true }).click();
}
const walkCard = (page: Page) =>
  page.getByRole('region', { name: 'Caminata del día', exact: true });

test('caminata de sesión: resultado real, reserva, pausa, offline, corrección y respaldo sin duplicar', async ({
  page,
  context,
}, testInfo) => {
  const fixture = await importFixture(page);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.getByRole('button', { name: 'Empezar sesión', exact: true }).click();
  await page.getByRole('button', { name: 'Comenzar entrenamiento', exact: true }).click();
  const card = walkCard(page);
  await expect(card).toHaveCount(1);
  await expect(card.getByRole('spinbutton')).toHaveValue('');
  await expect(card.getByRole('combobox')).toHaveValue('');
  await expect(card).toContainText('Sugerido: 10 min');
  await expect(page.locator('.workout-exercise').last()).toContainText('Bicho muerto');
  await completeWalk(card, '0');
  expect((await readState(page))?.cardio).toHaveLength(1);
  await completeWalk(card, '45');
  await expect(card.getByText('Caminata registrada', { exact: true })).toBeVisible();
  await expect.poll(async () => (await readState(page))?.cardio.length).toBe(2);
  const originalWalk = (await readState(page))!.cardio.find((entry) => entry.planId)!;
  expect(originalWalk).toMatchObject({
    minutes: 45,
    date: fixture.cardio[0].date,
    dayId: fixture.plans[0].days[0].id,
  });
  await expect(
    page.getByRole('button', { name: 'Agregar serie', exact: true }).first(),
  ).toBeEnabled();
  await expect(page.locator('.workout-exercise').first()).toContainText(
    '45 min reservados para caminar',
  );
  await card.getByRole('button', { name: 'Corregir registro', exact: true }).click();
  await card.getByRole('spinbutton').fill('8');
  await card.getByRole('combobox').selectOption('moderate');
  await card.getByRole('button', { name: 'Guardar corrección', exact: true }).click();
  await expect
    .poll(
      async () =>
        (await readState(page))?.cardio.find((entry) => entry.id === originalWalk.id)?.minutes,
    )
    .toBe(8);
  await expect(card).toContainText('8 min realizados');
  await expect(card).toContainText('/ 10 min sugeridos');

  await page
    .getByRole('spinbutton', {
      name: 'Press de pecho en máquina, serie 1, repeticiones',
      exact: true,
    })
    .fill('10');
  await page
    .getByRole('button', { name: 'Completar serie 1 de Press de pecho en máquina', exact: true })
    .click();
  await expect
    .poll(async () => (await readState(page))?.draft?.exercises[0].sets[0].completed)
    .toBe(true);
  await page.getByRole('button', { name: 'Cerrar cronómetro de descanso', exact: true }).click();
  await page.getByRole('button', { name: 'Pausar', exact: true }).click();
  await expect(card.getByRole('button', { name: 'Corregir registro', exact: true })).toBeDisabled();
  await expect(
    card.getByRole('button', { name: 'Desmarcar caminata', exact: true }),
  ).toBeDisabled();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Continuar entrenamiento', exact: true }).click();
  await expect(card).toContainText('8 min realizados');
  await expect(card.getByRole('button', { name: 'Corregir registro', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await expect(card.getByRole('button', { name: 'Corregir registro', exact: true })).toBeEnabled();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
    ),
  ).toBe(true);
  await card.screenshot({ path: testInfo.outputPath('walking-mobile.png') });
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Finalizar y guardar', exact: true }).click();
  await expect.poll(async () => (await readState(page))?.sessions.length).toBe(1);
  const saved = (await readState(page))!;
  expect(saved.draft).toBeNull();
  expect(saved.cardio).toHaveLength(2);
  expect(saved.cardio.find((entry) => entry.planId)?.id).toBe(originalWalk.id);
  await navigate(page, 'Progreso');
  await expect(
    page.getByText('13 minutos de cardio registrados en este período.', { exact: true }),
  ).toBeVisible();
  await navigate(page, 'Perfil');
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar respaldo', exact: true }).click();
  const download = await downloadEvent;
  const backup = await readFile((await download.path())!, 'utf8');
  expect((JSON.parse(backup) as AppData).cardio).toEqual(saved.cardio);
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByLabel('Importar respaldo', { exact: true }).setInputFiles({
    name: 'caminata-respaldo.json',
    mimeType: 'application/json',
    buffer: Buffer.from(backup),
  });
  await expect.poll(async () => (await readState(page))?.cardio).toEqual(saved.cardio);
  await context.setOffline(false);
  expect(errors).toEqual([]);
});

test('recuperación sin sesión: fallo de escritura visible tras navegar, reintento y desmarcado aislado', async ({
  page,
}, testInfo) => {
  await importFixture(page);
  const recovery = page.locator('.day-card.recovery');
  const card = recovery.getByRole('region', { name: 'Caminata del día', exact: true });
  // Deliberate, reversible failure injection in this test only. Reads still use
  // real IndexedDB; restoring put allows the application's real retry to persist.
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put;
    (window as Window & { restoreForjaPut?: () => void }).restoreForjaPut = () => {
      IDBObjectStore.prototype.put = original;
    };
    IDBObjectStore.prototype.put = function () {
      throw new DOMException('Fallo de escritura de prueba', 'QuotaExceededError');
    };
  });
  await completeWalk(card, '12');
  await expect(card.getByRole('alert')).toContainText('Hay cambios pendientes de guardar');
  expect((await readState(page))?.cardio).toHaveLength(1);
  await page.evaluate(() =>
    (window as Window & { restoreForjaPut?: () => void }).restoreForjaPut?.(),
  );
  // Retry from the global banner without remounting the card. Its local error
  // must clear when the shared persistence state confirms the successful write.
  await page
    .locator('.error-banner')
    .getByRole('button', { name: 'Reintentar guardado', exact: true })
    .click();
  await expect(card.getByText('Caminata registrada', { exact: true })).toBeVisible();
  await expect(card.getByRole('alert')).toHaveCount(0);
  await expect.poll(async () => (await readState(page))?.cardio.length).toBe(2);
  const savedWalkId = (await readState(page))!.cardio.find((entry) => entry.planId)?.id;

  // Fail a correction next, then remount and use the contextual retry to cover
  // both retry paths without claiming an unpersisted result was confirmed.
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put;
    (window as Window & { restoreForjaPut?: () => void }).restoreForjaPut = () => {
      IDBObjectStore.prototype.put = original;
    };
    IDBObjectStore.prototype.put = function () {
      throw new DOMException('Fallo de escritura de prueba', 'QuotaExceededError');
    };
  });
  await card.getByRole('button', { name: 'Corregir registro', exact: true }).click();
  await card.getByRole('spinbutton').fill('13');
  await card.getByRole('button', { name: 'Guardar corrección', exact: true }).click();
  await expect(card.getByRole('alert')).toContainText('Hay cambios pendientes de guardar');
  expect((await readState(page))?.cardio.find((entry) => entry.id === savedWalkId)?.minutes).toBe(
    12,
  );
  await navigate(page, 'Inicio');
  await navigate(page, 'Rutinas');
  await expect(card.getByText('Caminata registrada', { exact: true })).toHaveCount(0);
  await expect(card.getByText('Registro pendiente de confirmar', { exact: true })).toBeVisible();
  await card.screenshot({ path: testInfo.outputPath('walking-error-mobile.png') });
  await card.getByRole('button', { name: 'Corregir registro', exact: true }).click();
  await card.getByRole('button', { name: 'Cancelar corrección', exact: true }).click();
  await expect(card.getByText('Caminata registrada', { exact: true })).toHaveCount(0);
  await page.evaluate(() =>
    (window as Window & { restoreForjaPut?: () => void }).restoreForjaPut?.(),
  );
  await card.getByRole('button', { name: 'Reintentar guardado de caminata', exact: true }).click();
  await expect(card.getByText('Caminata registrada', { exact: true })).toBeVisible();
  await expect.poll(async () => (await readState(page))?.cardio.length).toBe(2);
  await card.screenshot({ path: testInfo.outputPath('walking-recovery-mobile.png') });
  let state = (await readState(page))!;
  expect(state.sessions).toHaveLength(0);
  expect(state.draft).toBeNull();
  expect(state.cardio.find((entry) => entry.planId)?.dayId).toBe('walking-recovery-day');
  expect(state.cardio.find((entry) => entry.planId)).toMatchObject({
    id: savedWalkId,
    minutes: 13,
  });
  await card.getByRole('button', { name: 'Desmarcar caminata', exact: true }).click();
  await expect.poll(async () => (await readState(page))?.cardio.length).toBe(1);
  await expect(card.getByRole('spinbutton')).toHaveValue('');
  await expect(card.getByRole('combobox')).toHaveValue('');
  state = (await readState(page))!;
  expect(state.cardio[0].id).toBe('manual-cardio-test');
  expect(state.sessions).toHaveLength(0);
  await page.reload();
  await navigate(page, 'Rutinas');
  await expect(card.getByRole('button', { name: 'Completar caminata', exact: true })).toBeVisible();
});

test('plan anterior: actualización incorpora caminatas y conserva historial y respaldo anterior', async ({
  page,
}) => {
  const fixture = await importFixture(page, true);
  await expect(
    page.getByRole('heading', { name: 'Tu rutina puede incorporar caminatas', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Empezar sesión', exact: true })).toBeEnabled();
  await expect(walkCard(page)).toHaveCount(0);
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Actualizar rutina con caminata', exact: true }).click();
  await expect.poll(async () => (await readState(page))?.plans.length).toBe(2);
  const state = (await readState(page))!;
  const current = state.plans.find((plan) => plan.id === state.activePlanId)!;
  expect(current.walkingVersion).toBe(1);
  expect(current.days.some((day) => Boolean(day.walk))).toBe(true);
  expect(current.days.every((day) => day.estimatedMinutes <= state.profile!.minutes)).toBe(true);
  expect(state.plans.find((plan) => plan.id === fixture.activePlanId)).toEqual(fixture.plans[0]);
  expect(state.cardio).toEqual(fixture.cardio);
  await expect(
    page.getByRole('heading', { name: 'Tu rutina puede incorporar caminatas', exact: true }),
  ).toHaveCount(0);
  await expect(walkCard(page).first()).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Versiones anteriores', exact: true }),
  ).toBeVisible();
});
