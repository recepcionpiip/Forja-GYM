import { useState } from 'react';
import { Activity, Camera, Plus, TrendingUp, Weight } from 'lucide-react';
import type { AppData, Measurement, CardioLog, TrainingMethod } from '../domain/types';
import { METHOD_INFO, methodOf, getSetTarget } from '../domain/methods';
import { calculateSessionVolume } from '../domain/engine';
import { exercises } from '../domain/exercises';
import { completedSets, formatDate, inPeriod, localDate, tonnage } from '../domain/metrics';
import BodyMap from './BodyMap';
import TrendChart from './TrendChart';
import SessionTimingEditor from './SessionTimingEditor';
import type { SessionTiming } from '../domain/session-timing';
const cardioLabels: Record<CardioLog['type'], string> = {
  walk: 'Caminata',
  incline: 'Cinta con inclinación',
  bike: 'Bicicleta',
  elliptical: 'Elíptico',
  moderate: 'Cardio moderado',
  intervals: 'Intervalos',
};
export default function Progress({
  data,
  onMeasurement,
  onCardio,
  onDeleteMeasurement,
  onCorrectTiming,
}: {
  data: AppData;
  onMeasurement: (m: Measurement) => void;
  onCardio: (c: CardioLog) => void;
  onDeleteMeasurement: (id: string) => void;
  onCorrectTiming: (id: string, timing: SessionTiming) => Promise<boolean>;
}) {
  const [period, setPeriod] = useState<'week' | 'month' | 'year'>('month');
  const [form, setForm] = useState<'measure' | 'cardio' | null>(null);
  const [error, setError] = useState('');
  const [photo, setPhoto] = useState<string>();
  const [exerciseId, setExerciseId] = useState('');
  const [method, setMethod] = useState<TrainingMethod>('standard');
  const [timingId, setTimingId] = useState<string | null>(null);
  const sessions = data.sessions
    .filter((s) => inPeriod(s.finishedAt!, period))
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const measurements = data.measurements
    .filter((m) => inPeriod(m.date, period))
    .sort((a, b) => a.date.localeCompare(b.date));
  const cardio = data.cardio.filter((c) => inPeriod(c.date, period));
  const weights = measurements
    .filter((m) => m.weight !== undefined)
    .map((m) => ({ label: formatDate(m.date), value: m.weight! }));
  const trained = exercises.filter((e) =>
    data.sessions.some((s) =>
      s.exercises.some((x) => x.exerciseId === e.id && x.sets.some((t) => t.completed)),
    ),
  );
  const selected = exerciseId || trained[0]?.id;
  const loadPoints = sessions.flatMap((s) => {
    const sets = s.exercises
      .filter((e) => e.exerciseId === selected && methodOf(e.prescription) === method)
      .flatMap((e) => e.sets.filter((x) => x.completed));
    return sets.length
      ? [{ label: formatDate(s.startedAt), value: Math.max(...sets.map((x) => x.weight)) }]
      : [];
  });
  const saveMeasurement = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    const f = new FormData(event.currentTarget);
    const result: Measurement = { id: crypto.randomUUID(), date: String(f.get('date')), photo };
    for (const key of ['weight', 'waist', 'chest', 'hips', 'arm', 'thigh'] as const) {
      const raw = f.get(key);
      if (raw) result[key] = Number(raw);
    }
    if (!photo && !['weight', 'waist', 'chest', 'hips', 'arm', 'thigh'].some((k) => f.get(k))) {
      setError('Ingresá al menos una medida o una foto.');
      return;
    }
    onMeasurement(result);
    setForm(null);
    setPhoto(undefined);
  };
  return (
    <div className="stack">
      <div className="page-title">
        <div>
          <p className="eyebrow">EL PROCESO TAMBIÉN CUENTA</p>
          <h1>
            Tu progreso<span>.</span>
          </h1>
        </div>
        <TrendingUp className="title-icon" />
      </div>
      <div className="toolbar">
        <div className="segmented" aria-label="Período">
          {(['week', 'month', 'year'] as const).map((p) => (
            <button key={p} className={p === period ? 'active' : ''} onClick={() => setPeriod(p)}>
              {p === 'week' ? '7 días' : p === 'month' ? '30 días' : '1 año'}
            </button>
          ))}
        </div>
        <button
          className="button secondary"
          onClick={() => {
            setForm(form === 'measure' ? null : 'measure');
            setError('');
          }}
        >
          <Plus size={17} /> Registrar medidas
        </button>
      </div>
      <div className="stats-grid four">
        <div className="stat">
          <span>Sesiones</span>
          <strong>{sessions.length}</strong>
          <small>en el período</small>
        </div>
        <div className="stat">
          <span>Series completadas</span>
          <strong>{completedSets(sessions)}</strong>
          <small>trabajo registrado</small>
        </div>
        <div className="stat">
          <span>Tiempo entrenando</span>
          <strong>
            {Math.round(sessions.reduce((n, s) => n + s.elapsedSeconds, 0) / 60)}
            <em> min</em>
          </strong>
          <small>sin pausas</small>
        </div>
        <div className="stat">
          <span>Tonelaje externo</span>
          <strong>
            {Math.round(tonnage(sessions)).toLocaleString('es-AR')}
            <em> kg</em>
          </strong>
          <small>sólo kg × repeticiones</small>
        </div>
      </div>
      {form === 'measure' && (
        <form className="card stack" onSubmit={saveMeasurement}>
          <h2>Un nuevo registro</h2>
          <div className="field-grid">
            <label className="field">
              Fecha
              <input
                name="date"
                type="date"
                defaultValue={localDate()}
                max={localDate()}
                required
              />
            </label>
            {(
              [
                ['weight', 'Peso (kg)'],
                ['waist', 'Cintura (cm)'],
                ['chest', 'Pecho (cm)'],
                ['hips', 'Cadera (cm)'],
                ['arm', 'Brazo (cm)'],
                ['thigh', 'Muslo (cm)'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="field">
                {label}
                <input
                  name={key}
                  type="number"
                  inputMode="decimal"
                  min={key === 'weight' ? 25 : 1}
                  max="400"
                  step="0.1"
                  placeholder="Opcional"
                />
              </label>
            ))}
          </div>
          <label className="field">
            <span>
              <Camera size={16} /> Foto opcional · local · máximo 2 MB
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) {
                  setPhoto(undefined);
                  return;
                }
                if (
                  f.size > 2_000_000 ||
                  !['image/jpeg', 'image/png', 'image/webp'].includes(f.type)
                ) {
                  setError('Elegí JPG, PNG o WebP de hasta 2 MB.');
                  e.target.value = '';
                  setPhoto(undefined);
                  return;
                }
                const reader = new FileReader();
                reader.onload = () => {
                  setPhoto(String(reader.result));
                  setError('');
                };
                reader.onerror = () => setError('No se pudo leer la imagen.');
                reader.readAsDataURL(f);
              }}
            />
          </label>
          {photo && <img className="photo-preview" alt="Vista previa del registro" src={photo} />}
          <p className="muted">
            La foto queda en este dispositivo y en tus respaldos. No se sube a Internet.
          </p>
          {error && (
            <p role="alert" className="danger">
              {error}
            </p>
          )}
          <div className="actions">
            <button className="button" type="submit">
              Guardar registro
            </button>
            <button type="button" className="button ghost" onClick={() => setForm(null)}>
              Cancelar
            </button>
          </div>
        </form>
      )}
      <div className="two-columns">
        <section className="card">
          <div className="section-heading">
            <h2>Peso corporal</h2>
            <Weight size={20} />
          </div>
          <div className="chart-number">
            {weights.at(-1)?.value ?? '—'}
            <span> kg</span>
          </div>
          <TrendChart points={weights} label="Peso corporal" unit="kg" />
          <p className="fine-print">
            La variación de peso no mide directamente cambios de grasa o músculo.
          </p>
        </section>
        <section className="card">
          <div className="section-heading">
            <h2>Evolución de cargas</h2>
            <TrendingUp size={20} />
          </div>
          {trained.length > 0 && (
            <label className="field sr-only-label">
              Ejercicio
              <select value={selected} onChange={(e) => setExerciseId(e.target.value)}>
                {trained.map((e) => (
                  <option value={e.id} key={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="field">
            Método de las cargas
            <select
              value={method}
              onChange={(event) => setMethod(event.target.value as TrainingMethod)}
            >
              {(['standard', 'ladder', 'bilbo', 'tempo', 'superset'] as const).map((value) => (
                <option key={value} value={value}>
                  {METHOD_INFO[value].name}
                </option>
              ))}
            </select>
          </label>
          <TrendChart
            points={loadPoints}
            label={`Mayor carga registrada · ${METHOD_INFO[method].name}`}
            unit="kg"
          />
          {method === 'superset' && (
            <p className="fine-print">
              Las parejas pueden variar entre sesiones. Consultá la pareja en el historial antes de
              comparar cargas; estos registros no generan aumentos automáticos.
            </p>
          )}
          <p className="fine-print">
            Cargas separadas por método; no equivalen a un 1RM ni a masa muscular. Bilbo incluye la
            serie larga y las habituales restantes.
          </p>
        </section>
      </div>
      <div className="two-columns">
        <section className="card">
          <p className="eyebrow">DÓNDE PUSISTE EL TRABAJO</p>
          <h2>Estímulo por músculo</h2>
          <BodyMap volume={calculateSessionVolume(sessions)} />
          <p className="fine-print">
            Series equivalentes estimadas: principal 1, secundario 0,5. Sólo series completadas. No
            es una medición fisiológica. Cada miniserie de escalera cuenta como una unidad
            conservadora, no como equivalencia exacta a una serie tradicional.
          </p>
        </section>
        <section className="card stack">
          <div className="section-heading">
            <h2>Movimiento que suma</h2>
            <Activity size={20} />
          </div>
          <p className="muted">
            {cardio.reduce((s, c) => s + c.minutes, 0)} minutos de cardio registrados en este
            período.
          </p>
          <button
            className="button secondary"
            onClick={() => setForm(form === 'cardio' ? null : 'cardio')}
          >
            <Plus size={17} /> Registrar cardio
          </button>
          {form === 'cardio' && (
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                onCardio({
                  id: crypto.randomUUID(),
                  date: String(f.get('date')),
                  type: f.get('type') as CardioLog['type'],
                  minutes: Number(f.get('minutes')),
                  intensity: f.get('intensity') as CardioLog['intensity'],
                });
                setForm(null);
              }}
            >
              <label className="field">
                Actividad
                <select name="type">
                  {Object.entries(cardioLabels).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <div className="field-grid">
                <label className="field">
                  Fecha
                  <input
                    type="date"
                    name="date"
                    defaultValue={localDate()}
                    max={localDate()}
                    required
                  />
                </label>
                <label className="field">
                  Duración (min)
                  <input type="number" name="minutes" min="1" max="300" required />
                </label>
              </div>
              <label className="field">
                Intensidad
                <select name="intensity">
                  <option value="easy">Suave · conversación cómoda</option>
                  <option value="moderate">Moderada · podés hablar</option>
                  <option value="hard">Alta · hablar cuesta</option>
                </select>
              </label>
              <button className="button" type="submit">
                Guardar cardio
              </button>
            </form>
          )}
          <div className="record-list">
            {cardio
              .slice()
              .reverse()
              .slice(0, 8)
              .map((c) => (
                <div className="record" key={c.id}>
                  <span>
                    {cardioLabels[c.type]}
                    <small>
                      {formatDate(c.date)} ·{' '}
                      {c.intensity === 'easy'
                        ? 'suave'
                        : c.intensity === 'moderate'
                          ? 'moderada'
                          : 'alta'}
                    </small>
                  </span>
                  <strong>{c.minutes} min</strong>
                </div>
              ))}
          </div>
          <h3>Récords de carga registrados</h3>
          {trained.length === 0 ? (
            <p className="muted">Tus primeros récords aparecen al guardar una sesión.</p>
          ) : (
            trained.flatMap((e) =>
              (['standard', 'ladder', 'bilbo', 'tempo', 'superset'] as const).map(
                (recordMethod) => {
                  const sets = data.sessions.flatMap((s) =>
                    s.exercises
                      .filter(
                        (x) => x.exerciseId === e.id && methodOf(x.prescription) === recordMethod,
                      )
                      .flatMap((x) => x.sets.filter((s) => s.completed)),
                  );
                  if (!sets.length) return null;
                  return (
                    <div className="record" key={`${e.id}-${recordMethod}`}>
                      <span>
                        {e.name}
                        <small>{METHOD_INFO[recordMethod].name}</small>
                      </span>
                      <strong>{Math.max(...sets.map((s) => s.weight))} kg</strong>
                    </div>
                  );
                },
              ),
            )
          )}
        </section>
      </div>
      <section className="card">
        <div className="section-heading">
          <h2>Medidas y fotografías</h2>
          <span className="tag">Sólo en tu dispositivo</span>
        </div>
        {measurements.length === 0 ? (
          <p className="muted">Registrá tu punto de partida cuando quieras.</p>
        ) : (
          <div className="measurement-grid">
            {measurements
              .slice()
              .reverse()
              .map((m) => (
                <article className="measurement" key={m.id}>
                  {m.photo && (
                    <img src={m.photo} alt={`Progreso del ${formatDate(m.date)}`} loading="lazy" />
                  )}
                  <h3>{formatDate(m.date)}</h3>
                  {(
                    [
                      ['weight', 'Peso', 'kg'],
                      ['waist', 'Cintura', 'cm'],
                      ['chest', 'Pecho', 'cm'],
                      ['hips', 'Cadera', 'cm'],
                      ['arm', 'Brazo', 'cm'],
                      ['thigh', 'Muslo', 'cm'],
                    ] as const
                  ).map(
                    ([k, label, unit]) =>
                      m[k] !== undefined && (
                        <p key={k}>
                          {label}:{' '}
                          <b>
                            {m[k]} {unit}
                          </b>
                        </p>
                      ),
                  )}
                  <button
                    className="text-button danger"
                    onClick={() => {
                      if (confirm('¿Eliminar este registro y su foto?')) onDeleteMeasurement(m.id);
                    }}
                  >
                    Eliminar registro
                  </button>
                </article>
              ))}
          </div>
        )}
      </section>
      <section className="card">
        <h2>Historial de entrenamiento</h2>
        {sessions.length === 0 ? (
          <p className="muted">Tu historial se construye con sesiones reales.</p>
        ) : (
          sessions
            .slice()
            .reverse()
            .map((s) => (
              <details className="history-item" key={s.id}>
                <summary>
                  <span>
                    {s.name}
                    <small>
                      {formatDate(s.startedAt)} · {Math.round(s.elapsedSeconds / 60)} min ·{' '}
                      {completedSets([s])} series
                    </small>
                  </span>
                  <span>Ver sesión</span>
                </summary>
                <div className="stack">
                  {timingId === s.id ? (
                    <SessionTimingEditor
                      key={s.id}
                      session={s}
                      onCancel={() => setTimingId(null)}
                      onSave={async (timing) => {
                        const saved = await onCorrectTiming(s.id, timing);
                        if (saved) setTimingId(null);
                        return saved;
                      }}
                    />
                  ) : (
                    <button className="button secondary" onClick={() => setTimingId(s.id)}>
                      Corregir duración y horario
                    </button>
                  )}
                  {s.exercises.map((e, i) => (
                    <div key={i}>
                      <h3>{e.exerciseName}</h3>
                      <p className="fine-print">{METHOD_INFO[methodOf(e.prescription)].name}</p>
                      {e.prescription.supersetPartnerId && (
                        <p className="fine-print">
                          Pareja:{' '}
                          {exercises.find((x) => x.id === e.prescription.supersetPartnerId)?.name}
                        </p>
                      )}
                      <p className="muted">
                        {e.sets
                          .map((x, index) => ({
                            ...x,
                            target: getSetTarget(e.prescription, index),
                          }))
                          .filter((x) => x.completed)
                          .map(
                            (x) =>
                              `${x.target.label}: ${x.weight} kg × ${x.reps}${exercises.find((item) => item.id === e.exerciseId)?.unit === 'seconds' ? ' s' : ' reps'} · RIR ${x.rir}${x.pain ? ' · molestia' : ''}`,
                          )
                          .join(' / ') || 'Sin series completadas'}
                      </p>
                    </div>
                  ))}
                  <p>
                    Esfuerzo: {s.difficulty ? `${s.difficulty}/10` : 'sin registrar'}
                    {s.discomfort ? ` · Molestias: ${s.discomfort}` : ''}
                  </p>
                </div>
              </details>
            ))
        )}
      </section>
    </div>
  );
}
