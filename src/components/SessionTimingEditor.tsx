import { useState } from 'react';
import type { Session } from '../domain/types';
import { sessionSeconds } from '../domain/metrics';
import { correctSessionTiming, localDateTime, type SessionTiming } from '../domain/session-timing';

export default function SessionTimingEditor({
  session,
  onSave,
  onCancel,
  finishing = false,
}: {
  session: Session;
  onSave: (timing: SessionTiming) => Promise<boolean>;
  onCancel: () => void;
  finishing?: boolean;
}) {
  const [minutes, setMinutes] = useState(() => String(Math.floor(sessionSeconds(session) / 60)));
  const [end, setEnd] = useState(() =>
    localDateTime(session.finishedAt ?? new Date(session.idlePausedAt ?? Date.now()).toISOString()),
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;
    setError('');
    try {
      const date = new Date(end);
      if (!end || !Number.isFinite(date.getTime()))
        throw new Error('Indicá una fecha y hora de fin válidas.');
      const timing = { minutes: Number(minutes.replace(',', '.')), finishedAt: date.toISOString() };
      correctSessionTiming(session, timing);
      setSaving(true);
      if (!(await onSave(timing)))
        setError('No se guardó el cambio. Revisá el aviso de guardado e intentá nuevamente.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo guardar el horario.');
    } finally {
      setSaving(false);
    }
  }
  return (
    <form
      className="timing-editor stack"
      aria-label="Corregir tiempo de entrenamiento"
      onSubmit={submit}
    >
      <div>
        <h3>Tiempo real de entrenamiento</h3>
        {session.idlePausedAt !== undefined && (
          <p className="notice">
            El tiempo mostrado incluye los 15 minutos hasta la pausa automática. Revisá cuándo
            terminaste realmente antes de guardar.
          </p>
        )}
        <p className="muted">
          Inicio: {new Date(session.startedAt).toLocaleString('es-AR')}. Incluí los descansos entre
          series, pero descontá las pausas largas y el tiempo que quedó abierta por olvido.
        </p>
      </div>
      <label className="field">
        Duración real (minutos)
        <input
          type="text"
          inputMode="decimal"
          required
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
          onFocus={(e) => e.currentTarget.select()}
          disabled={saving}
        />
      </label>
      <label className="field">
        Terminó el
        <input
          type="datetime-local"
          step="1"
          required
          value={end}
          onChange={(e) => setEnd(e.target.value)}
          disabled={saving}
        />
      </label>
      <p className="fine-print">
        Si entrenaste ayer, elegí la fecha y hora de ayer. No se cambian tus ejercicios, cargas ni
        repeticiones.
      </p>
      {error && (
        <p className="notice danger" role="alert">
          {error}
        </p>
      )}
      <div className="timing-actions">
        <button className="button" type="submit" disabled={saving}>
          {saving
            ? 'Guardando…'
            : finishing
              ? 'Confirmar tiempo y finalizar'
              : 'Guardar tiempo corregido'}
        </button>
        <button className="button secondary" type="button" disabled={saving} onClick={onCancel}>
          Cancelar corrección
        </button>
      </div>
    </form>
  );
}
