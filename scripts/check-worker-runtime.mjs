import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
await mkdir('artifacts', { recursive: true });
const probe = createServer();
await new Promise((resolve) => probe.listen(0, '127.0.0.1', resolve));
const port = probe.address().port;
await new Promise((resolve) => probe.close(resolve));
const child = spawn(
  process.execPath,
  [
    'node_modules/wrangler/bin/wrangler.js',
    'dev',
    '--config',
    'server/test/wrangler.jsonc',
    '--ip',
    '127.0.0.1',
    '--port',
    String(port),
    '--local',
  ],
  {
    env: {
      ...process.env,
      CI: 'true',
      WRANGLER_SEND_METRICS: 'false',
      WRANGLER_LOG_PATH: path.resolve('artifacts/runtime-test.log'),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  },
);
child.stdout.on('data', () => {});
child.stderr.on('data', () => {});
let exited = false;
child.once('exit', () => {
  exited = true;
});
try {
  const until = Date.now() + 45000;
  let response;
  while (Date.now() < until && !exited) {
    try {
      response = await fetch(`http://127.0.0.1:${port}`, { signal: AbortSignal.timeout(2000) });
      break;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  assert(response, 'No se pudo iniciar el runtime de Cloudflare.');
  assert.equal(response.status, 200, 'El runtime real rechazó la construcción del envío push.');
  const body = await response.json();
  assert.deepEqual(body, {
    ok: true,
    bytes: 4096,
    redirect: 'manual',
    encoding: 'aes128gcm',
    vapid: true,
  });
  console.log(
    'Runtime Cloudflare: cifrado real, VAPID y solicitud sin redirecciones aprobados. No se enviaron notificaciones.',
  );
} finally {
  child.kill();
}
