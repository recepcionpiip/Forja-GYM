import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Check, Footprints, LoaderCircle, Pencil, Undo2 } from 'lucide-react';
import { formatDate, localDate } from '../domain/metrics';
import type { CardioLog, PlanDay } from '../domain/types';

interface Props {
  walk: NonNullable<PlanDay['walk']>;
  planId: string;
  dayId: string;
  date: string;
  cardio: CardioLog[];
  onComplete: (entry: CardioLog) => Promise<boolean>;
  onRemove: (id: string) => Promise<boolean>;
  disabled?: boolean;
  disabledReason?: string;
  saving: boolean;
  saveError: string;
  onRetry: () => Promise<boolean>;
}
const intensityNames: Record<CardioLog['intensity'], string> = {
  easy: 'Suave',
  moderate: 'Moderada',
  hard: 'Alta',
};

export default function WalkCard({
  walk,
  planId,
  dayId,
  date,
  cardio,
  onComplete,
  onRemove,
  disabled = false,
  disabledReason = 'Continuá el entrenamiento para registrar o corregir esta caminata.',
  saving,
  saveError,
  onRetry,
}: Props) {
  const headingId = useId();
  const existing = cardio.find(
    (entry) =>
      entry.type === 'walk' &&
      entry.planId === planId &&
      entry.dayId === dayId &&
      entry.date === date,
  );
  const [minutes, setMinutes] = useState('');
  const [intensity, setIntensity] = useState<CardioLog['intensity'] | ''>('');
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [removeRetryId, setRemoveRetryId] = useState<string | null>(null);
  const inFlight = useRef(false);
  const persistenceFailed = useRef(false);
  const observedSaveError = useRef(Boolean(saveError));
  const busy = pending || saving;
  const blocked = disabled || busy;
  const problem = saveError || error;
  useEffect(() => {
    if (saveError) observedSaveError.current = true;
    else if (!saving && observedSaveError.current) {
      observedSaveError.current = false;
      // A successful retry from App also confirms this card's optimistic data.
      // Preserve unrelated form-validation errors when storage recovers.
      if (persistenceFailed.current) {
        persistenceFailed.current = false;
        setError('');
        setRemoveRetryId(null);
      }
    }
  }, [saveError, saving]);

  async function retrySave() {
    if (disabled || inFlight.current) return;
    inFlight.current = true;
    setPending(true);
    try {
      if (await onRetry()) {
        persistenceFailed.current = false;
        setError('');
        setRemoveRetryId(null);
      }
    } catch (cause) {
      persistenceFailed.current = true;
      setError(cause instanceof Error ? cause.message : 'No se pudo guardar. Reintentá.');
    } finally {
      setPending(false);
      inFlight.current = false;
    }
  }

  async function persist(entry: CardioLog) {
    if (disabled || inFlight.current) return;
    if (entry.date !== localDate()) {
      setError(
        'Cambió el día. Revisá la fecha actual de la tarjeta y volvé a confirmar la caminata.',
      );
      return;
    }
    inFlight.current = true;
    setPending(true);
    setError('');
    persistenceFailed.current = false;
    setRemoveRetryId(null);
    try {
      if (await onComplete(entry)) {
        setEditing(false);
        setMinutes('');
        setIntensity('');
      } else {
        persistenceFailed.current = true;
        setError('No se confirmó el guardado. Reintentá antes de cerrar la aplicación.');
      }
    } catch (cause) {
      persistenceFailed.current = true;
      setError(
        cause instanceof Error ? cause.message : 'No se pudo guardar la caminata. Reintentá.',
      );
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const actualMinutes = Number(minutes);
    if (
      !Number.isInteger(actualMinutes) ||
      actualMinutes < 1 ||
      actualMinutes > 300 ||
      !intensity
    ) {
      persistenceFailed.current = false;
      setError('Ingresá entre 1 y 300 minutos realizados y elegí la intensidad real.');
      return;
    }
    void persist({
      id: existing?.id ?? crypto.randomUUID(),
      type: 'walk',
      date,
      planId,
      dayId,
      minutes: actualMinutes,
      intensity,
    });
  }

  async function remove(id: string) {
    if (disabled || inFlight.current) return;
    if (date !== localDate()) {
      setError('Cambió el día. Revisá la fecha actual antes de desmarcar una caminata.');
      return;
    }
    inFlight.current = true;
    setPending(true);
    setError('');
    persistenceFailed.current = false;
    try {
      if (await onRemove(id)) {
        setEditing(false);
        setMinutes('');
        setIntensity('');
        setRemoveRetryId(null);
      } else {
        persistenceFailed.current = true;
        setRemoveRetryId(id);
        setError('No se confirmó el desmarcado. Reintentá para guardar el cambio.');
      }
    } catch (cause) {
      persistenceFailed.current = true;
      setRemoveRetryId(id);
      setError(cause instanceof Error ? cause.message : 'No se pudo desmarcar la caminata.');
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  return (
    <section
      className={`walk-card stack ${existing && !problem && !busy ? 'recorded' : ''}`}
      aria-labelledby={headingId}
    >
      <div className="section-heading">
        <div>
          <p className="eyebrow">PARA CERRAR EL DÍA</p>
          <h3 id={headingId}>Caminata del día</h3>
        </div>
        <Footprints size={24} aria-hidden="true" />
      </div>
      <div className="walk-target">
        <span className="tag">Sugerido: {walk.minutes} min</span>
        <span className="tag">Suave</span>
        <span className="muted">Registro: {formatDate(date)}</span>
      </div>
      <p className="muted">{walk.note}</p>
      {disabled && <p className="notice">{disabledReason}</p>}
      {busy && (
        <p className="walk-feedback" role="status">
          <LoaderCircle size={17} className="spin" aria-hidden="true" />
          Guardando cambios…
        </p>
      )}
      {problem && (
        <div className="stack">
          <p className="notice danger" role="alert">
            {saveError
              ? 'Hay cambios pendientes de guardar en este dispositivo. Reintentá antes de cerrar la aplicación.'
              : error}
          </p>
          {saveError ? (
            <button
              type="button"
              className="button secondary"
              disabled={blocked}
              onClick={() => void retrySave()}
            >
              Reintentar guardado de caminata
            </button>
          ) : removeRetryId ? (
            <button
              type="button"
              className="button secondary"
              disabled={blocked}
              onClick={() => void remove(removeRetryId)}
            >
              Reintentar desmarcado
            </button>
          ) : (
            existing && (
              <button
                type="button"
                className="button secondary"
                disabled={blocked}
                onClick={() => void persist(existing)}
              >
                Reintentar guardado
              </button>
            )
          )}
        </div>
      )}

      {existing && !editing ? (
        <div className="stack">
          <div className="walk-result" role="status">
            <Check size={21} aria-hidden="true" />
            <div>
              <strong>
                {busy
                  ? 'Guardando caminata'
                  : problem
                    ? 'Registro pendiente de confirmar'
                    : 'Caminata registrada'}
              </strong>
              <p>
                <b>{existing.minutes} min realizados</b> / {walk.minutes} min sugeridos
              </p>
              <p className="muted">Intensidad real: {intensityNames[existing.intensity]}</p>
            </div>
          </div>
          <div className="actions">
            <button
              type="button"
              className="button secondary"
              disabled={blocked}
              onClick={() => {
                setMinutes(String(existing.minutes));
                setIntensity(existing.intensity);
                setEditing(true);
                setError('');
              }}
            >
              <Pencil size={16} aria-hidden="true" />
              Corregir registro
            </button>
            <button
              type="button"
              className="button ghost"
              disabled={blocked}
              onClick={() => void remove(existing.id)}
            >
              <Undo2 size={16} aria-hidden="true" />
              Desmarcar caminata
            </button>
          </div>
        </div>
      ) : (
        <form className="stack" onSubmit={submit}>
          <div className="field-grid">
            <label className="field">
              Minutos realizados de caminata
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={300}
                step={1}
                required
                value={minutes}
                placeholder="Minutos reales"
                disabled={blocked}
                onChange={(event) => setMinutes(event.target.value)}
              />
            </label>
            <label className="field">
              Intensidad real de la caminata
              <select
                required
                value={intensity}
                disabled={blocked}
                onChange={(event) =>
                  setIntensity(event.target.value as CardioLog['intensity'] | '')
                }
              >
                <option value="">Elegí cómo se sintió</option>
                <option value="easy">Suave</option>
                <option value="moderate">Moderada</option>
                <option value="hard">Alta</option>
              </select>
            </label>
          </div>
          <p className="fine-print">
            Registrá sólo los minutos realizados, aunque sean menos que la sugerencia.
          </p>
          <div className="actions">
            <button type="submit" className="button" disabled={blocked}>
              {pending ? 'Guardando…' : editing ? 'Guardar corrección' : 'Completar caminata'}
              <Check size={17} aria-hidden="true" />
            </button>
            {editing && (
              <button
                type="button"
                className="button ghost"
                disabled={pending}
                onClick={() => {
                  setEditing(false);
                  setError('');
                }}
              >
                Cancelar corrección
              </button>
            )}
          </div>
        </form>
      )}
      <p className="fine-print">
        Tu caminata quedará también en Progreso. Podés registrarla antes de finalizar el
        entrenamiento.
      </p>
    </section>
  );
}
