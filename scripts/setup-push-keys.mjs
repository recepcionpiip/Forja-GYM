import { createECDH } from 'node:crypto';
import { access, writeFile } from 'node:fs/promises';
const file = new URL('../server/.dev.vars.json', import.meta.url);
let exists = false;
try {
  await access(file);
  exists = true;
} catch {}
if (exists) {
  console.log('Las claves VAPID ya existen. No se reemplazaron.');
} else {
  const ecdh = createECDH('prime256v1');
  ecdh.generateKeys();
  await writeFile(
    file,
    JSON.stringify({
      VAPID_PUBLIC_KEY: ecdh.getPublicKey().toString('base64url'),
      VAPID_PRIVATE_KEY: ecdh.getPrivateKey().toString('base64url'),
    }),
    { flag: 'wx', mode: 0o600 },
  );
  console.log(
    'Claves VAPID creadas en archivo local ignorado por Git. No compartir ni rotar con suscripciones activas.',
  );
}
