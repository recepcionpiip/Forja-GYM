export interface Release {
  version: string;
  build: string;
}
declare const __APP_VERSION__: string;
declare const __BUILD_ID__: string;
export const installedRelease: Release = { version: __APP_VERSION__, build: __BUILD_ID__ };

async function workerRelease(worker: ServiceWorker): Promise<Release> {
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => {
      channel.port1.close();
      reject(new Error('No pudimos confirmar la instalación completa. Volvé a intentar.'));
    }, 10000);
    channel.port1.onmessage = (event) => {
      clearTimeout(timer);
      channel.port1.close();
      resolve(event.data);
    };
    worker.postMessage({ type: 'FORJA_GET_RELEASE' }, [channel.port2]);
  });
}

function deadline<T>(promise: Promise<T>, ms = 30000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () =>
        reject(
          new Error('La comprobación tardó demasiado. Volvé a intentar con una conexión estable.'),
        ),
      ms,
    );
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export async function checkAppUpdate(onRelease?: (release: Release) => void): Promise<{
  release: Release;
  worker: ServiceWorker | null;
} | null> {
  if (!navigator.onLine)
    throw new Error('Necesitás conexión a Internet para buscar una actualización.');
  if (!('serviceWorker' in navigator) || import.meta.env.DEV)
    throw new Error('Las actualizaciones están disponibles en la app publicada mediante HTTPS.');
  const response = await fetch(`${import.meta.env.BASE_URL}app-version.json?check=${Date.now()}`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error('No pudimos comprobar la versión publicada. Volvé a intentar.');
  const release: unknown = await response.json();
  if (
    !release ||
    typeof release !== 'object' ||
    !('version' in release) ||
    !('build' in release) ||
    typeof release.version !== 'string' ||
    typeof release.build !== 'string'
  )
    throw new Error('La información de la actualización no es válida. Intentá más tarde.');
  onRelease?.(release as Release);
  const registration = await deadline(
    navigator.serviceWorker.getRegistration(import.meta.env.BASE_URL),
  );
  if (!registration)
    throw new Error(
      'La app todavía está preparando el acceso offline. Esperá un momento y reintentá.',
    );
  await deadline(registration.update());
  const installing = registration.installing;
  if (installing && installing.state !== 'installed' && installing.state !== 'activated') {
    await new Promise<void>((resolve, reject) => {
      const finish = (error?: Error) => {
        clearTimeout(timer);
        installing.removeEventListener('statechange', changed);
        error ? reject(error) : resolve();
      };
      const changed = () => {
        if (installing.state === 'installed' || installing.state === 'activated') finish();
        if (installing.state === 'redundant')
          finish(
            new Error(
              'No se pudo descargar la actualización completa. Tu versión actual sigue disponible.',
            ),
          );
      };
      const timer = setTimeout(
        () => finish(new Error('La descarga tardó demasiado. Volvé a intentar.')),
        45000,
      );
      installing.addEventListener('statechange', changed);
      changed();
    });
  }
  const candidate = registration.waiting ?? registration.active;
  if (!candidate || (await workerRelease(candidate)).build !== release.build)
    throw new Error(
      'La publicación todavía se está completando. Tu versión actual sigue disponible; volvé a intentar en un momento.',
    );
  if (!registration.waiting && release.build === installedRelease.build) return null;
  // A newer worker can already be active while this tab still renders the previous bundle.
  return { release: release as Release, worker: registration.waiting };
}

export async function activateAppUpdate(worker: ServiceWorker | null): Promise<void> {
  if (!worker || worker.state === 'activated') return;
  await new Promise<void>((resolve, reject) => {
    const finish = (error?: Error) => {
      clearTimeout(timer);
      worker.removeEventListener('statechange', changed);
      error ? reject(error) : resolve();
    };
    const changed = () => {
      if (worker.state === 'activated') finish();
      if (worker.state === 'redundant')
        finish(new Error('Esta actualización fue reemplazada. Buscá nuevamente.'));
    };
    const timer = setTimeout(
      () =>
        finish(
          new Error(
            'No se pudo activar la actualización. Cerrá las otras ventanas de FORJA y volvé a intentar.',
          ),
        ),
      20000,
    );
    worker.addEventListener('statechange', changed);
    worker.postMessage({ type: 'FORJA_ACTIVATE_UPDATE' });
    changed();
  });
}

/** An activated worker is not enough: the page must actually be controlled by it. */
export async function waitForUpdateController(release: Release): Promise<void> {
  const container = navigator.serviceWorker;
  await new Promise<void>((resolve, reject) => {
    let finished = false;
    const finish = (error?: Error) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      container.removeEventListener('controllerchange', check);
      error ? reject(error) : resolve();
    };
    const check = () => {
      const controller = container.controller;
      if (!controller || finished) return;
      void workerRelease(controller)
        .then((actual) => {
          if (controller === container.controller && actual.build === release.build) finish();
        })
        .catch(() => {
          /* A previous controller can disappear during takeover. */
        });
    };
    const timer = setTimeout(
      () =>
        finish(
          new Error(
            'La nueva versión todavía no controla esta ventana. Volvé a buscar la actualización e intentá nuevamente.',
          ),
        ),
      20000,
    );
    container.addEventListener('controllerchange', check);
    check();
  });
}
