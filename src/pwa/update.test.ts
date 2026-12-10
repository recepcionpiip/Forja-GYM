import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { activateAppUpdate, checkAppUpdate, installedRelease } from './update';

class TestWorker extends EventTarget {
  state = 'installed';
  release = { version: '0.7.1', build: 'next-build' };
  postMessage = vi.fn((message: { type: string }, ports?: MessagePort[]) => {
    if (message.type === 'FORJA_GET_RELEASE') ports?.[0].postMessage(this.release);
  });
  change(state: string) {
    this.state = state;
    this.dispatchEvent(new Event('statechange'));
  }
}
function setup(release = installedRelease, worker: TestWorker | null = null) {
  const registration = {
    update: vi.fn().mockResolvedValue(undefined),
    waiting: worker,
    active: worker,
    installing: null as TestWorker | null,
  };
  vi.stubGlobal('navigator', {
    onLine: true,
    serviceWorker: { getRegistration: vi.fn().mockResolvedValue(registration) },
  });
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => release }));
  return registration;
}
beforeEach(() => vi.stubEnv('DEV', false));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe('actualización explícita de la PWA', () => {
  it('sin conexión no consulta ni activa workers', async () => {
    setup();
    vi.stubGlobal('navigator', { onLine: false });
    await expect(checkAppUpdate()).rejects.toThrow('Necesitás conexión');
    expect(fetch).not.toHaveBeenCalled();
  });
  it('confirma la versión actual después de comprobar el servidor', async () => {
    const registration = setup();
    await expect(checkAppUpdate()).resolves.toBeNull();
    expect(registration.update).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('app-version.json?check='),
      expect.objectContaining({ cache: 'no-store' }),
    );
  });
  it('prepara una versión completa sin activarla automáticamente', async () => {
    const worker = new TestWorker();
    setup(worker.release, worker);
    expect((await checkAppUpdate())?.worker).toBe(worker);
    expect(worker.postMessage.mock.calls.map(([message]) => message.type)).toEqual([
      'FORJA_GET_RELEASE',
    ]);
  });
  it('rechaza una publicación que no coincide con el worker instalado', async () => {
    const worker = new TestWorker();
    setup({ ...worker.release, build: 'another-build' }, worker);
    await expect(checkAppUpdate()).rejects.toThrow('publicación todavía');
  });
  it('no anuncia éxito si una descarga queda redundante', async () => {
    const worker = new TestWorker();
    worker.state = 'installing';
    const registration = setup(worker.release);
    registration.installing = worker;
    const check = checkAppUpdate();
    const assertion = expect(check).rejects.toThrow('descargar la actualización completa');
    await vi.waitFor(() => expect(registration.update).toHaveBeenCalled());
    worker.change('redundant');
    await assertion;
  });
  it('la activación explícita espera a que el worker esté activo', async () => {
    const worker = new TestWorker();
    let finished = false;
    const activation = activateAppUpdate(worker as unknown as ServiceWorker).then(() => {
      finished = true;
    });
    expect(worker.postMessage).toHaveBeenCalledWith({ type: 'FORJA_ACTIVATE_UPDATE' });
    expect(finished).toBe(false);
    worker.change('activated');
    await activation;
    expect(finished).toBe(true);
  });
  it('un worker que no responde no deja el botón esperando indefinidamente', async () => {
    vi.useFakeTimers();
    const worker = new TestWorker();
    const assertion = expect(activateAppUpdate(worker as unknown as ServiceWorker)).rejects.toThrow(
      'No se pudo activar',
    );
    await vi.advanceTimersByTimeAsync(20000);
    await assertion;
  });
  it('un error de red o metadatos inválidos no se presenta como versión vigente', async () => {
    setup();
    vi.mocked(fetch).mockRejectedValueOnce(new Error('network'));
    await expect(checkAppUpdate()).rejects.toThrow('network');
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ version: 7 }),
    } as Response);
    await expect(checkAppUpdate()).rejects.toThrow('no es válida');
  });
});
