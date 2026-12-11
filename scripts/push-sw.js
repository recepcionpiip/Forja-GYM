// Appended to the generated offline service worker. No remote code or dynamic target URLs.
self.addEventListener('push', (event) => {
  let payload;
  try {
    payload = event.data?.json();
  } catch {
    payload = null;
  }
  const kind = ['idle', 'rest', 'test'].includes(payload?.kind) ? payload.kind : 'test';
  const copy = {
    idle: [
      '¿Seguís entrenando?',
      'Pasaron 15 minutos sin nuevos registros sincronizados. Abrí FORJA para continuar o finalizar.',
    ],
    rest: [
      'Descanso terminado',
      'Ya terminó el descanso programado. Abrí FORJA cuando estés listo para seguir.',
    ],
    test: ['FORJA GYM · Aviso de prueba', 'Los avisos de este dispositivo están funcionando.'],
  };
  event.waitUntil(
    self.registration.showNotification(copy[kind][0], {
      body: copy[kind][1],
      tag: 'forja-' + kind,
      icon: new URL('./icons/icon-192-blue.png', self.registration.scope).href,
      data: { target: 'entrenamiento' },
    }),
  );
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const client = windows.find((c) => c.url.startsWith(self.registration.scope));
      if (client) {
        await client.focus();
        client.postMessage({ type: 'FORJA_OPEN_WORKOUT' });
      } else
        await self.clients.openWindow(new URL('./#entrenamiento', self.registration.scope).href);
    })(),
  );
});
