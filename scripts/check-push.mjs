// Creates and removes an isolated test subscription; never schedules a delivered notification.
import assert from 'node:assert/strict';
import { createECDH, randomBytes } from 'node:crypto';
const base =
  process.env.FORJA_PUSH_URL ||
  'https://forja-gym-notifications.forja-gym-recepcionpiip.workers.dev';
const origin = 'https://recepcionpiip.github.io';
const token = randomBytes(32).toString('hex');
async function call(path, method, data, options = {}) {
  const response = await fetch(base + path, {
    method,
    headers: {
      Origin: origin,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...options,
    },
    ...(data ? { body: JSON.stringify(data) } : {}),
    signal: AbortSignal.timeout(15000),
  });
  return { status: response.status, headers: response.headers, data: await response.json() };
}
const config = await call('/config', 'GET');
assert.equal(config.status, 200);
assert.match(config.data.publicKey, /^[A-Za-z0-9_-]{87}$/);
assert.equal(config.headers.get('Access-Control-Allow-Origin'), origin);
assert.equal(
  (await call('/config', 'GET', undefined, { Origin: 'https://invalid.example' })).status,
  403,
);
assert.equal(
  (
    await call(
      '/schedule',
      'PUT',
      { revision: 1, idle: null, rest: null },
      { Authorization: 'Bearer invalid' },
    )
  ).status,
  401,
);
const ecdh = createECDH('prime256v1');
ecdh.generateKeys();
const subscription = {
  endpoint: 'https://web.push.apple.com/forja-isolated-never-sent',
  keys: {
    p256dh: ecdh.getPublicKey().toString('base64url'),
    auth: randomBytes(16).toString('base64url'),
  },
};
try {
  assert.equal((await call('/device', 'POST', subscription)).status, 200);
  const updated = await call('/schedule', 'PUT', { revision: 2, idle: null, rest: null });
  assert.equal(updated.status, 200);
  assert.equal(updated.data.revision, 2);
  const stale = await call('/schedule', 'PUT', {
    revision: 1,
    idle: Date.now() + 900000,
    rest: Date.now() + 90000,
  });
  assert.equal(stale.status, 200);
  assert.equal(stale.data.revision, 2);
  assert.equal(
    (await call('/schedule', 'PUT', { revision: 3, idle: null, rest: null, weight: 80 })).status,
    400,
  );
} finally {
  assert.equal((await call('/device', 'DELETE')).status, 200);
}
assert.equal((await call('/schedule', 'PUT', { revision: 4, idle: null, rest: null })).status, 410);
console.log(
  'Servidor HTTPS: clave pública, CORS, autenticación, suscripción, revisiones, rechazo de datos personales y eliminación verificados. Sin enviar notificaciones.',
);
