import { test, expect } from '@playwright/test';

test('avisos requieren activación; permiso rechazado no envía datos ni afecta la app', async ({
  page,
}) => {
  let requests = 0;
  await page.route(
    'https://forja-gym-notifications.forja-gym-recepcionpiip.workers.dev/**',
    async (route) => {
      requests++;
      await route.fulfill({ json: {} });
    },
  );
  await page.addInitScript(() => {
    Object.defineProperty(window, 'PushManager', { configurable: true, value: class {} });
    Object.defineProperty(window, 'Notification', {
      configurable: true,
      value: class {
        static permission = 'default';
        static async requestPermission() {
          return 'denied';
        }
      },
    });
  });
  await page.goto('/');
  await page.getByRole('navigation').getByRole('button', { name: 'Perfil', exact: true }).click();
  const panel = page.getByRole('region', { name: 'Avisos del entrenamiento' });
  await expect(panel.getByText('Avisos desactivados.', { exact: true })).toBeVisible();
  expect(requests).toBe(0);
  await panel.getByRole('button', { name: 'Activar avisos', exact: true }).click();
  await expect(panel.getByRole('alert')).toContainText('No se habilitaron');
  expect(requests).toBe(0);
  await page.getByRole('navigation').getByRole('button', { name: 'Inicio', exact: true }).click();
  await expect(page.getByRole('navigation')).toBeVisible();
});

test('activación, prueba, preferencias, persistencia y baja (proveedor simulado sólo en prueba)', async ({
  page,
}) => {
  await page.addInitScript(() => {
    // WebKit's keepalive requests bypass Playwright routing. Mock only this provider at fetch.
    const realFetch = window.fetch.bind(window);
    (window as any).__pushCalls = [];
    window.fetch = async (input, options) => {
      const url = String(input);
      if (!url.startsWith('https://forja-gym-notifications.forja-gym-recepcionpiip.workers.dev/'))
        return realFetch(input, options);
      const path = new URL(url).pathname;
      (window as any).__pushCalls.push({
        path,
        method: options?.method,
        data: JSON.parse(String(options?.body || 'null')),
      });
      if (path === '/test') {
        const count = (window as any).__pushCalls.filter((c: any) => c.path === '/test').length;
        if (count > 2) return Response.json({ code: 'RATE_LIMITED' }, { status: 429 });
        if (count === 2) return Response.json({ ok: true, alreadyScheduled: true });
      }
      return Response.json(path === '/config' ? { publicKey: 'a'.repeat(87) } : { ok: true });
    };
    Object.defineProperty(window, 'PushManager', { configurable: true, value: class {} });
    Object.defineProperty(window, 'Notification', {
      configurable: true,
      value: class {
        static permission = 'granted';
        static async requestPermission() {
          return 'granted';
        }
      },
    });
    const sub = {
      toJSON: () => ({
        endpoint: 'https://web.push.apple.com/test',
        keys: { auth: 'a'.repeat(22), p256dh: 'b'.repeat(87) },
      }),
      unsubscribe: async () => true,
    };
    const registration = {
      pushManager: { getSubscription: async () => sub, subscribe: async () => sub },
    };
    Object.defineProperty(navigator.serviceWorker, 'ready', {
      configurable: true,
      value: Promise.resolve(registration),
    });
    Object.defineProperty(navigator.serviceWorker, 'getRegistration', {
      configurable: true,
      value: async () => registration,
    });
  });
  await page.goto('/');
  await page.getByRole('navigation').getByRole('button', { name: 'Perfil', exact: true }).click();
  const panel = page.getByRole('region', { name: 'Avisos del entrenamiento' });
  await panel.getByRole('button', { name: 'Activar avisos', exact: true }).click();
  await expect(panel.getByRole('button', { name: 'Enviar aviso de prueba' })).toBeEnabled();
  await expect
    .poll(() =>
      page.evaluate(() => (window as any).__pushCalls.some((c: any) => c.path === '/schedule')),
    )
    .toBe(true);
  const calls = await page.evaluate(() => (window as any).__pushCalls);
  expect(Object.keys(calls.find((c: any) => c.path === '/device')!.data).sort()).toEqual([
    'endpoint',
    'keys',
  ]);
  await panel.getByRole('button', { name: 'Enviar aviso de prueba' }).click();
  await expect(panel.getByRole('status')).toContainText('15 segundos');
  await panel.getByRole('button', { name: 'Enviar aviso de prueba' }).click();
  await expect(panel.getByRole('status')).toContainText('Ya hay una prueba programada');
  await panel.getByRole('button', { name: 'Enviar aviso de prueba' }).click();
  await expect(panel.getByRole('alert')).toContainText('Esperá un minuto');
  await expect(panel.getByRole('alert')).not.toContainText('conexión');
  await panel.getByLabel('Avisarme cuando termine el descanso').uncheck();
  await page.reload();
  await page.getByRole('navigation').getByRole('button', { name: 'Perfil', exact: true }).click();
  await expect(panel.getByLabel('Avisarme cuando termine el descanso')).not.toBeChecked();
  await panel.getByRole('button', { name: 'Desactivar avisos', exact: true }).click();
  await expect(panel.getByRole('button', { name: 'Activar avisos', exact: true })).toBeVisible();
  expect(
    await page.evaluate(() =>
      (window as any).__pushCalls.some((c: any) => c.path === '/device' && c.method === 'DELETE'),
    ),
  ).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem('forja-push-v1'))).toBeNull();
});
