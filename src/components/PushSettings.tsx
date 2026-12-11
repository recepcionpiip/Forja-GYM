import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import {
  changePushPreferences,
  disablePush,
  enablePush,
  flushPush,
  pushSnapshot,
  pushUnavailable,
  subscribePush,
  testPush,
} from '../notifications/client';

export function PushSyncNotice() {
  const [state, setState] = useState(pushSnapshot);
  useEffect(() => subscribePush(() => setState(pushSnapshot())), []);
  if (!state.enabled || !/No se|Sin conexión|Permiso|venció|offline|· \d{3}/i.test(state.status))
    return null;
  return (
    <p className="notice" role="status">
      Avisos: {state.status} Podés revisarlos en Perfil.
    </p>
  );
}

export default function PushSettings() {
  const [state, setState] = useState(pushSnapshot);
  const [preferences, setPreferences] = useState({ idle: state.idle, rest: state.rest });
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  useEffect(() => subscribePush(() => setState(pushSnapshot())), []);
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo completar la acción.');
    } finally {
      setBusy(false);
      setState(pushSnapshot());
    }
  }
  return (
    <section className="card stack" aria-label="Avisos del entrenamiento">
      <div className="section-heading">
        <h2>Avisos del entrenamiento</h2>
        <Bell size={23} />
      </div>
      <p className="muted">
        Recibí un aviso aunque el iPhone esté bloqueado. Activarlos comparte con nuestro servidor en
        Cloudflare una suscripción de este dispositivo y los horarios de los avisos. No se envían tu
        perfil, ejercicios ni pesos.
      </p>
      <label className="check-label">
        <input
          type="checkbox"
          checked={preferences.idle}
          disabled={busy}
          onChange={(e) => {
            const p = { ...preferences, idle: e.target.checked };
            setPreferences(p);
            if (state.enabled) changePushPreferences(p);
          }}
        />
        Recordarme después de 15 minutos sin registros
      </label>
      <label className="check-label">
        <input
          type="checkbox"
          checked={preferences.rest}
          disabled={busy}
          onChange={(e) => {
            const p = { ...preferences, rest: e.target.checked };
            setPreferences(p);
            if (state.enabled) changePushPreferences(p);
          }}
        />
        Avisarme cuando termine el descanso
      </label>
      <p className="fine-print">
        En iPhone: iOS 16.4 o posterior y FORJA agregada a la pantalla de inicio. Requiere Internet;
        Enfoque y los ajustes de notificaciones pueden silenciar o demorar avisos. No muestra un
        contador en vivo en la pantalla bloqueada. Para borrar la suscripción del servidor también
        necesitás conexión.
      </p>
      {pushUnavailable() && <p className="notice">{pushUnavailable()}</p>}
      <div className="actions">
        {!state.enabled ? (
          <button
            className="button"
            disabled={busy || !!pushUnavailable() || (!preferences.idle && !preferences.rest)}
            onClick={() => void run(() => enablePush(preferences))}
          >
            Activar avisos
          </button>
        ) : (
          <>
            <button className="button secondary" disabled={busy} onClick={() => void run(testPush)}>
              Enviar aviso de prueba
            </button>
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => void run(flushPush)}
            >
              Sincronizar avisos
            </button>
          </>
        )}
        {state.registered && (
          <button className="text-button" disabled={busy} onClick={() => void run(disablePush)}>
            Desactivar avisos
          </button>
        )}
      </div>
      <p role="status" className="fine-print">
        {busy
          ? 'Procesando…'
          : state.status ||
            (state.enabled ? 'Avisos activados en este dispositivo.' : 'Avisos desactivados.')}
      </p>
      {error && (
        <p role="alert" className="notice">
          {error}
        </p>
      )}
    </section>
  );
}
