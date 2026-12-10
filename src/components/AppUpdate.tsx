import { useEffect, useRef, useState } from 'react';
import { ArrowUpCircle, RefreshCw } from 'lucide-react';
import { activateAppUpdate, checkAppUpdate, installedRelease } from '../pwa/update';

export default function AppUpdate({ blocked }: { blocked: string }) {
  const [status, setStatus] = useState<
    'idle' | 'checking' | 'ready' | 'current' | 'error' | 'applying'
  >('idle');
  const [message, setMessage] = useState(
    'Buscá e instalá las novedades desde acá. Tus rutinas y registros se conservan.',
  );
  const [pending, setPending] = useState<Awaited<ReturnType<typeof checkAppUpdate>>>(null);
  const alive = useRef(true),
    block = useRef(blocked);
  block.current = blocked;
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const busy = status === 'checking' || status === 'applying';
  async function check() {
    setStatus('checking');
    setMessage('Buscando y preparando la última versión…');
    setPending(null);
    try {
      const result = await checkAppUpdate();
      if (!alive.current) return;
      setPending(result);
      setStatus(result ? 'ready' : 'current');
      setMessage(
        result
          ? `Versión ${result.release.version} lista. Instalá la actualización para reiniciar la app.`
          : 'Ya tenés la última versión de la app.',
      );
    } catch (error) {
      if (!alive.current) return;
      setStatus('error');
      setMessage(
        error instanceof Error
          ? error.message
          : 'No pudimos comprobar la actualización. Intentá nuevamente.',
      );
    }
  }
  async function apply() {
    if (!pending || block.current) return;
    if (!navigator.onLine) {
      setStatus('error');
      setMessage('Conectate a Internet y volvé a buscar la actualización.');
      return;
    }
    setStatus('applying');
    setMessage('Instalando la actualización…');
    try {
      await activateAppUpdate(pending.worker);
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
      <p className="muted" role="status" aria-live="polite">
        {message}
      </p>
      {blocked && <p className="fine-print">{blocked}</p>}
      <button
        className="button secondary"
        disabled={busy || (status === 'ready' && Boolean(blocked))}
        onClick={() => void (status === 'ready' ? apply() : check())}
      >
        <RefreshCw size={18} className={busy ? 'update-spinning' : undefined} />
        {status === 'ready'
          ? 'Instalar actualización y reiniciar'
          : status === 'checking'
            ? 'Buscando actualización…'
            : status === 'applying'
              ? 'Instalando…'
              : 'Actualizar versión de la app'}
      </button>
    </section>
  );
}
