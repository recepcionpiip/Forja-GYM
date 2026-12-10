import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { protocolFixture } from '../src/test-fixtures/protocols';

async function releaseServer() {
  let next = false,
    fail = false,
    corrupt = false;
  const server = createServer(async (request, response) => {
    try {
      const name = decodeURIComponent(new URL(request.url!, 'http://localhost').pathname);
      if (fail && name === '/app-version.json') {
        response.writeHead(503);
        response.end();
        return;
      }
      const root = path.resolve(next ? 'artifacts/update-next' : 'dist');
      const file = path.resolve(root, '.' + (name === '/' ? '/index.html' : name));
      if (!file.startsWith(root + path.sep)) {
        response.writeHead(403);
        response.end();
        return;
      }
      let content = await readFile(file);
      if (corrupt && name === '/index.html') content = Buffer.from('incomplete deployment');
      const types: Record<string, string> = {
        '.js': 'application/javascript',
        '.json': 'application/json',
        '.html': 'text/html',
        '.css': 'text/css',
        '.svg': 'image/svg+xml',
        '.png': 'image/png',
        '.webp': 'image/webp',
        '.webmanifest': 'application/manifest+json',
      };
      response.writeHead(200, {
        'Content-Type': types[path.extname(file)] || 'application/octet-stream',
        'Cache-Control': ['/sw.js', '/app-version.json'].includes(name)
          ? 'no-store'
          : 'public, max-age=3600',
      });
      response.end(content);
    } catch {
      response.writeHead(404);
      response.end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address() as { port: number };
  return {
    url: `http://127.0.0.1:${address.port}/`,
    publish: () => {
      next = true;
    },
    corrupt: (value: boolean) => {
      corrupt = value;
    },
    fail: (value: boolean) => {
      fail = value;
    },
    close: () =>
      new Promise<void>((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}

test('Perfil actualiza una compilación real, conserva el borrador y funciona offline', async ({
  page,
  context,
}, info) => {
  const server = await releaseServer();
  try {
    await page.goto(server.url);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    const nav = async (name: string) =>
      page.getByRole('navigation').getByRole('button', { name, exact: true }).click();
    await nav('Perfil');
    const nextRelease = JSON.parse(
      await readFile('artifacts/update-next/app-version.json', 'utf8'),
    );
    await expect(page.locator('.app-update')).toContainText('Ya tenés la última versión');
    const originalBuild = await page.locator('.app-update').getAttribute('data-build');
    const fixture = protocolFixture();
    page.once('dialog', (d) => d.accept());
    await page.getByLabel('Importar respaldo', { exact: true }).setInputFiles({
      name: 'update-test.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(fixture)),
    });
    await expect(page.getByText('Respaldo importado correctamente.')).toBeVisible();
    const otherWindow = await context.newPage();
    await otherWindow.goto(server.url);
    server.publish();
    await nav('Inicio');
    await nav('Perfil');
    await expect(
      page.getByRole('button', {
        name: `Actualizar a ${nextRelease.version} y reiniciar`,
        exact: true,
      }),
    ).toBeDisabled();
    await expect(page.locator('.release-status')).toContainText(
      `Versión ${nextRelease.version} disponible`,
    );
    await expect(page.locator('.app-update')).toHaveAttribute('data-build', originalBuild!);
    await expect(page.locator('.app-update')).toContainText('Pausá o finalizá');
    await page.getByRole('button', { name: 'Continuar entrenamiento', exact: true }).click();
    await page
      .getByRole('spinbutton', { name: /serie 1, peso en kg/ })
      .first()
      .fill('24.5');
    await page.getByRole('button', { name: 'Pausar', exact: true }).click();
    await nav('Perfil');
    const install = page.getByRole('button', {
      name: `Actualizar a ${nextRelease.version} y reiniciar`,
      exact: true,
    });
    await expect(install).toBeEnabled();
    await page.setViewportSize({ width: 320, height: 720 });
    await page
      .locator('.app-update')
      .screenshot({ path: info.outputPath('perfil-actualizacion.png') });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
    await install.click();
    await expect(page.locator('.app-update')).toHaveAttribute('data-build', nextRelease.build);
    await expect(page.locator('.installed-version')).toContainText(nextRelease.version);
    expect(otherWindow.isClosed()).toBe(false);
    await expect(page.locator('.app-update')).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Persona ficticia', exact: true }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Continuar entrenamiento', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Continuar', exact: true })).toBeVisible();
    await expect(page.getByRole('spinbutton', { name: /serie 1, peso en kg/ }).first()).toHaveValue(
      '24.5',
    );
    await context.setOffline(true);
    await page.reload();
    await nav('Perfil');
    await expect(page.locator('.app-update')).toContainText('Necesitás conexión');
    server.fail(true);
    await context.setOffline(false);
    await expect(page.locator('.app-update')).toContainText('No pudimos comprobar');
    server.fail(false);
    await page.getByRole('button', { name: 'Actualizar versión de la app', exact: true }).click();
    await expect(page.locator('.app-update')).toContainText('Ya tenés la última versión');
    await nav('Rutinas');
    await expect(
      page.getByRole('button', { name: 'Actualizar versión de la app', exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: 'Revisar y generar rutina', exact: true }),
    ).toBeVisible();
  } finally {
    await server.close();
  }
});

test('una publicación con HTML inconsistente conserva la versión anterior y permite reintentar', async ({
  page,
  context,
}) => {
  const server = await releaseServer();
  try {
    await page.goto(server.url);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    const nav = async () =>
      page.getByRole('navigation').getByRole('button', { name: 'Perfil', exact: true }).click();
    await nav();
    await expect(page.locator('.app-update')).toContainText('Ya tenés la última versión');
    const original = await page.locator('.app-update').getAttribute('data-build');
    server.publish();
    server.corrupt(true);
    await page.getByRole('button', { name: 'Actualizar versión de la app', exact: true }).click();
    await expect(page.locator('.app-update')).toContainText(
      /descargar la actualización completa|publicación todavía/,
    );
    await context.setOffline(true);
    await page.reload();
    await nav();
    await expect(page.locator('.app-update')).toHaveAttribute('data-build', original!);
    server.corrupt(false);
    await context.setOffline(false);
    await expect(page.getByRole('button', { name: /^Actualizar a .+ y reiniciar$/ })).toBeEnabled();
    await page.getByRole('button', { name: /^Actualizar a .+ y reiniciar$/ }).click();
    await expect(page.locator('.app-update')).not.toHaveAttribute('data-build', original!);
  } finally {
    await server.close();
  }
});
