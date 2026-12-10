import { useEffect, useRef, useState } from 'react';
import { ArrowUpCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import {
  activateAppUpdate,
  checkAppUpdate,
  installedRelease,
  waitForUpdateController,
  type Release,
} from '../pwa/update';

export default function AppUpdate({ blocked }: { blocked: string }) {
  const [status, setStatus] = useState<
    'idle' | 'checking' | 'ready' | 'current' | 'error' | 'applying'
  >('checking');
  const [message, setMessage] = useState('Comprobando la versión publicada…');
  const [published, setPublished] = useState<Release | null>(null);
  const [pending, setPending] = useState<Awaited<ReturnType<typeof checkAppUpdate>>>(null);
  const alive = useRef(true),
    block = useRef(blocked),
    checking = useRef(false),
    applying = useRef(false),
    request = useRef(0);
  block.current = blocked;
  useEffect(() => {
    alive.current = true;
    void check();
    const online = () => {
      void check();
    };
    const offline = () => {
      if (applying.current) return;
      request.current++;
      checking.current = false;
      setPending(null);
      setPublished(null);
      setStatus('error');
      setMessage('Necesitás conexión a Internet para comprobar la versión disponible.');
    };
    window.addEventListener('online', online);
    window.addEventListener('offline', offline);
    return () => {
      alive.current = false;
      request.current++;
      window.removeEventListener('online', online);
      window.removeEventListener('offline', offline);
    };
  }, []);
  const busy = status === 'checking' || status === 'applying';
  async function check() {
    if (checking.current || applying.current) return;
    checking.current = true;
    const id = ++request.current;
    setStatus('checking');
    setMessage('Comprobando la versión publicada…');
    setPending(null);
    setPublished(null);
    try {
      const result = await checkAppUpdate((release) => {
        if (!alive.current || id !== request.current) return;
        setPublished(release);
        setMessage(
          release.build === installedRelease.build
            ? 'Verificando la instalación…'
            : 'Descargando y verificando la actualización. No cierres la app.',
        );
      });
      if (!alive.current || id !== request.current) return;
      setPending(result);
      setStatus(result ? 'ready' : 'current');
      setMessage(
        result
          ? 'Descarga completa. Tocá actualizar para instalarla y abrir la nueva versión. Tus datos se conservan.'
          : 'No necesitás instalar nada. Tus rutinas y registros se conservan.',
      );
    } catch (error) {
      if (!alive.current || id !== request.current) return;
      setStatus('error');
      setMessage(
        error instanceof Error
          ? error.message
          : 'No pudimos comprobar la actualización. Intentá nuevamente.',
      );
    } finally {
      if (id === request.current) checking.current = false;
    }
  }
  async function apply() {
    if (!pending || block.current || applying.current) return;
    if (!navigator.onLine) {
      setStatus('error');
      setMessage('Conectate a Internet y volvé a buscar la actualización.');
      return;
    }
    applying.current = true;
    setStatus('applying');
    setMessage('Instalando la actualización…');
    try {
      await activateAppUpdate(pending.worker);
      await waitForUpdateController(pending.release);
      if (!alive.current) return;
      if (block.current) {
        setStatus('ready');
        setMessage(
          'Actualización preparada. Resolvé el aviso para reiniciar sin interrumpir tus datos.',
        );
        return;
      }
      try {
        sessionStorage.setItem('forja-update-return', 'profile');
      } catch {
        /* The reload remains safe when sessionStorage is unavailable. */
      }
      location.reload();
    } catch (error) {
      if (!alive.current) return;
      setStatus('error');
      setMessage(error instanceof Error ? error.message : 'No se pudo instalar. Volvé a intentar.');
    } finally {
      applying.current = false;
    }
  }
  return (
    <section
      className="card stack app-update"
      aria-labelledby="app-update-title"
      data-build={installedRelease.build}
    >
      <div className="section-heading">
        <div>
          <p className="eyebrow">APLICACIÓN</p>
          <h2 id="app-update-title">Versión y actualizaciones</h2>
        </div>
        <ArrowUpCircle size={25} />
      </div>
      <p className="installed-version">
        Versión {installedRelease.version} <span>· Instalada</span>
      </p>
      <div
        className={`release-status ${status === 'current' ? 'current' : ''}`}
        role="status"
        aria-live="polite"
      >
        <strong>
          {status === 'current' ? (
            <>
              <CheckCircle2 size={18} /> Ya tenés la última versión de la app.
            </>
          ) : published && published.build !== installedRelease.build ? (
            published.version === installedRelease.version ? (
              `Nueva revisión de la versión ${published.version} disponible`
            ) : (
              `Versión ${published.version} disponible`
            )
          ) : status === 'checking' ? (
            'Buscando la última versión…'
          ) : (
            'Versión disponible: sin comprobar'
          )}
        </strong>
        <p className="muted">{message}</p>
      </div>
      {blocked && <p className="fine-print">{blocked}</p>}
      <button
        className="button secondary"
        disabled={busy || (status === 'ready' && Boolean(blocked))}
        onClick={() => void (status === 'ready' ? apply() : check())}
      >
        <RefreshCw size={18} className={busy ? 'update-spinning' : undefined} />
        {status === 'ready'
          ? `Actualizar a ${pending?.release.version} y reiniciar`
          : status === 'checking'
            ? 'Buscando actualización…'
            : status === 'applying'
              ? 'Instalando…'
              : 'Actualizar versión de la app'}
      </button>
    </section>
  );
}
