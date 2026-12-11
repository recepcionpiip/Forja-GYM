import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { expect, it, vi } from 'vitest';
function worker() {
  const handlers: Record<string, (event: any) => void> = {};
  const showNotification = vi.fn(async () => {}),
    openWindow = vi.fn(async () => {}),
    matchAll = vi.fn(async () => [] as any[]);
  vm.runInNewContext(readFileSync('scripts/push-sw.js', 'utf8'), {
    URL,
    self: {
      registration: { scope: 'https://recepcionpiip.github.io/Forja-GYM/', showNotification },
      clients: { openWindow, matchAll },
      addEventListener: (name: string, fn: any) => {
        handlers[name] = fn;
      },
    },
  });
  return { handlers, showNotification, openWindow, matchAll };
}
it('el push siempre muestra aviso visible con texto propio y no permite destinos del payload', async () => {
  const w = worker();
  let done!: Promise<void>;
  w.handlers.push({
    data: { json: () => ({ kind: 'rest', body: 'untrusted', url: 'https://evil.test' }) },
    waitUntil: (p: Promise<void>) => {
      done = p;
    },
  });
  await done;
  expect(w.showNotification).toHaveBeenCalledWith(
    'Descanso terminado',
    expect.objectContaining({ tag: 'forja-rest', data: { target: 'entrenamiento' } }),
  );
  expect(w.showNotification.mock.calls[0]).not.toContain('untrusted');
});
it('un toque enfoca una ventana existente y no reanuda la sesión', async () => {
  const w = worker(),
    focus = vi.fn(async () => {}),
    postMessage = vi.fn();
  let done!: Promise<void>;
  w.matchAll.mockResolvedValue([
    { url: 'https://recepcionpiip.github.io/Forja-GYM/', focus, postMessage },
  ]);
  w.handlers.notificationclick({
    notification: { close: vi.fn() },
    waitUntil: (p: Promise<void>) => {
      done = p;
    },
  });
  await done;
  expect(focus).toHaveBeenCalled();
  expect(postMessage).toHaveBeenCalledWith({ type: 'FORJA_OPEN_WORKOUT' });
  expect(w.openWindow).not.toHaveBeenCalled();
});
it('sin ventana abre la ruta segura de la app para consultar el borrador', async () => {
  const w = worker();
  let done!: Promise<void>;
  w.handlers.notificationclick({
    notification: { close: vi.fn() },
    waitUntil: (p: Promise<void>) => {
      done = p;
    },
  });
  await done;
  expect(w.openWindow).toHaveBeenCalledWith(
    'https://recepcionpiip.github.io/Forja-GYM/#entrenamiento',
  );
});
