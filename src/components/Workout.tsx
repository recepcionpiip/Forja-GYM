import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Circle,
  Clock3,
  Minus,
  Pause,
  Play,
  Plus,
  Repeat2,
  Save,
  ShieldAlert,
  Timer,
  X,
} from 'lucide-react';
import { getExercise } from '../domain/exercises';
import { recommendProgression } from '../domain/engine';
import {
  hasPendingExerciseData,
  isExerciseComplete,
  replaceSessionExercise,
  sessionAlternatives,
  substitutionBlock,
} from '../domain/exercise-actions';
import ExerciseReplacement from './ExerciseReplacement';
import { checkAdditionalSet } from '../domain/set-budget';
import { restorePlannedSets } from '../domain/session';
import {
  applyTrainingMethod,
  getSetTarget,
  METHOD_INFO,
  methodAvailability,
} from '../domain/methods';
import {
  MUSCLE_LABELS,
  type LoggedSet,
  type Profile,
  type Session,
  type SessionExercise,
  type TrainingMethod,
  type PlanDay,
  type CardioLog,
} from '../domain/types';
import { localDate } from '../domain/metrics';
import WalkCard from './WalkCard';
import StretchingCard from './StretchingCard';
import { sessionStretches } from '../domain/stretching';
import SupersetControls from './SupersetControls';
import SetNumberInput from './SetNumberInput';
import ExerciseThumbnail from './ExerciseGuide';
import { exerciseGuides } from '../visuals/exercise-guides';
import SessionTimingEditor from './SessionTimingEditor';
import IdleSessionNotice from './IdleSessionNotice';
import { needsTimingReview, type SessionTiming } from '../domain/session-timing';
import { nextSupersetSet, supersetRest } from '../domain/supersets';

interface Props {
  session: Session;
  profile: Profile;
  history: Session[];
  plannedDay?: PlanDay;
  onChange: (session: Session) => void;
  onFinish: (timing?: SessionTiming) => Promise<boolean>;
  onResume: () => void;
  reviewOnOpen?: boolean;
  onClose: () => void;
  walk?: PlanDay['walk'];
  cardio: CardioLog[];
  onWalk: (entry: CardioLog) => Promise<boolean>;
  onRemoveWalk: (id: string) => Promise<boolean>;
  walkSaving: boolean;
  walkSaveError: string;
  onRetryWalkSave: () => Promise<boolean>;
}
const clock = (seconds: number) =>
  `${Math.floor(Math.max(0, seconds) / 60)
    .toString()
    .padStart(2, '0')}:${Math.floor(Math.max(0, seconds) % 60)
    .toString()
    .padStart(2, '0')}`;
const newSet = (rir: number): LoggedSet => ({
  id: crypto.randomUUID(),
  weight: 0,
  reps: 0,
  rir,
  completed: false,
  technique: false,
  pain: false,
});

export default function Workout({
  session,
  profile,
  history,
  plannedDay,
  onChange,
  onFinish,
  onResume,
  reviewOnOpen = false,
  onClose,
  walk,
  cardio,
  onWalk,
  onRemoveWalk,
  walkSaving,
  walkSaveError,
  onRetryWalkSave,
}: Props) {
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState('');
  const [substituting, setSubstituting] = useState<string | null>(null);
  const [expandedExercises, setExpandedExercises] = useState<Record<string, boolean>>({});
  const [exerciseStatus, setExerciseStatus] = useState('');
  const [pendingMethods, setPendingMethods] = useState<Record<string, TrainingMethod>>({});
  const [methodStatus, setMethodStatus] = useState('');
  const [editingTime, setEditingTime] = useState(
    reviewOnOpen && session.exercises.some((e) => e.sets.some((s) => s.completed)),
  );
  const [finishing, setFinishing] = useState(false);
  useEffect(() => {
    if (reviewOnOpen) {
      if (!session.exercises.some((e) => e.sets.some((s) => s.completed)))
        setError(
          'No hay series completadas para guardar. Podés seguir entrenando o descartar la sesión desde Perfil.',
        );
      else document.getElementById('finish-session-time')?.scrollIntoView({ block: 'center' });
    }
  }, [reviewOnOpen]);
  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);
  const paused = session.status === 'paused';
  const seconds =
    session.elapsedSeconds +
    (session.status === 'active' && session.runningSince
      ? Math.max(0, Math.floor((now - session.runningSince) / 1000))
      : 0);
  const rest = session.restEndsAt ? Math.max(0, Math.ceil((session.restEndsAt - now) / 1000)) : 0;
  const sets = session.exercises.flatMap((exercise) => exercise.sets);
  const completed = sets.filter((set) => set.completed).length;
  const hasPain = sets.some((set) => set.pain) || session.discomfort.trim().length > 0;
  const walkDate = localDate(new Date(now));
  const reservedWalkMinutes = Math.max(
    walk?.minutes ?? 0,
    cardio.find(
      (entry) =>
        entry.type === 'walk' &&
        entry.planId === session.planId &&
        entry.dayId === session.dayId &&
        entry.date === walkDate,
    )?.minutes ?? 0,
  );

  function changeExercise(index: number, value: SessionExercise, extra: Partial<Session> = {}) {
    onChange({
      ...session,
      ...extra,
      exercises: session.exercises.map((exercise, position) =>
        position === index ? value : exercise,
      ),
    });
  }
  function changeSet(exerciseIndex: number, setIndex: number, changes: Partial<LoggedSet>) {
    const exercise = session.exercises[exerciseIndex];
    const previous = exercise.sets[setIndex];
    const next = { ...previous, ...changes };
    // Editing a recorded result requires re-confirming that set.
    if (
      changes.completed === undefined &&
      ('weight' in changes || 'reps' in changes || 'rir' in changes)
    )
      next.completed = false;
    changeExercise(exerciseIndex, {
      ...exercise,
      sets: exercise.sets.map((set, index) => (index === setIndex ? next : set)),
    });
  }
  function completeSet(exerciseIndex: number, setIndex: number) {
    setError('');
    const exercise = session.exercises[exerciseIndex];
    const set = exercise.sets[setIndex];
    if (!set.completed && exercise.prescription.method === 'superset') {
      const next = nextSupersetSet(session);
      if (next?.exerciseIndex !== exerciseIndex || next.setIndex !== setIndex) {
        setError('Seguí la ronda A → B. Consultá el siguiente paso en Superseries.');
        return;
      }
    }
    if (
      !set.completed &&
      (!Number.isFinite(set.reps) ||
        set.reps <= 0 ||
        set.reps > 300 ||
        !Number.isFinite(set.weight) ||
        set.weight < 0 ||
        set.weight > 1000 ||
        !Number.isFinite(set.rir) ||
        set.rir < 0 ||
        set.rir > 10)
    ) {
      setError(
        'Ingresá las repeticiones o segundos realizados antes de completar la serie. Revisá también kg y RIR.',
      );
      return;
    }
    changeExercise(
      exerciseIndex,
      {
        ...exercise,
        sets: exercise.sets.map((item, index) =>
          index === setIndex ? { ...item, completed: !item.completed } : item,
        ),
      },
      {
        restEndsAt: set.completed
          ? session.restEndsAt
          : Date.now() +
            (exercise.prescription.method === 'superset'
              ? supersetRest(session, exerciseIndex)
              : getSetTarget(exercise.prescription, setIndex).restSeconds) *
              1000,
      },
    );
    setNow(Date.now());
    const finishedExercise =
      !set.completed && exercise.sets.every((item, index) => index === setIndex || item.completed);
    if (finishedExercise) {
      setExpandedExercises((previous) => ({ ...previous, [exercise.exerciseId]: false }));
      setExerciseStatus(
        `${exercise.exerciseName}: ejercicio completado. Podés volver a ver sus series.`,
      );
      if (exercise.prescription.method !== 'superset') {
        requestAnimationFrame(() => {
          const heading = document.getElementById(`exercise-${exerciseIndex}`);
          heading?.focus({ preventScroll: true });
          heading?.scrollIntoView({ block: 'nearest' });
        });
      }
    }
    if (!set.completed && exercise.prescription.method === 'superset') {
      const updated = {
        ...session,
        exercises: session.exercises.map((e, i) =>
          i !== exerciseIndex
            ? e
            : {
                ...e,
                sets: e.sets.map((s, j) => (j !== setIndex ? s : { ...s, completed: true })),
              },
        ),
      };
      const next = nextSupersetSet(updated);
      if (next) {
        const heading = document.getElementById(`exercise-${next.exerciseIndex}`);
        heading?.scrollIntoView({ block: 'start', behavior: 'smooth' });
        heading?.focus({ preventScroll: true });
      } else if (finishedExercise) {
        requestAnimationFrame(() => document.getElementById(`exercise-${exerciseIndex}`)?.focus());
      }
    }
  }
  function pauseResume() {
    const timestamp = Date.now();
    if (paused) {
      setEditingTime(false);
      onResume();
    } else
      onChange({
        ...session,
        status: 'paused',
        elapsedSeconds:
          session.elapsedSeconds +
          (session.runningSince
            ? Math.max(0, Math.floor((timestamp - session.runningSince) / 1000))
            : 0),
        runningSince: undefined,
        restEndsAt: undefined,
      });
    setNow(timestamp);
  }
  async function finish(review = false) {
    if (finishing || walkSaving) return;
    if (!completed) {
      setError(
        'Completá al menos una serie para guardar el entrenamiento. Podés volver y continuar más tarde.',
      );
      return;
    }
    if (review || needsTimingReview(session)) {
      setEditingTime(true);
      requestAnimationFrame(() =>
        document.getElementById('finish-session-time')?.scrollIntoView({ block: 'center' }),
      );
      return;
    }
    await submitFinish();
  }
  async function submitFinish(timing?: SessionTiming): Promise<boolean> {
    if (!completed || finishing || walkSaving) return false;
    if (
      completed < sets.length &&
      !window.confirm(
        `Completaste ${completed} de ${sets.length} series. ¿Guardar esta sesión como parcial? Las series pendientes no sumarán volumen.`,
      )
    )
      return false;
    setFinishing(true);
    try {
      return await onFinish(timing);
    } finally {
      setFinishing(false);
    }
  }
  function addSeries(exerciseIndex: number) {
    const budget = checkAdditionalSet(
      session,
      exerciseIndex,
      profile,
      history,
      Date.now(),
      reservedWalkMinutes,
    );
    if (!budget.allowed) {
      setError(budget.reason);
      return;
    }
    const entry = session.exercises[exerciseIndex];
    const added = newSet(entry.prescription.rir);
    changeExercise(exerciseIndex, {
      ...entry,
      sets: [...entry.sets, added],
    });
    setExerciseStatus(`Serie ${entry.sets.length + 1} agregada a ${entry.exerciseName}.`);
    requestAnimationFrame(() => {
      const row = document.getElementById(`set-${added.id}`);
      row?.focus({ preventScroll: true });
      row?.scrollIntoView({ block: 'center' });
    });
    setError('');
  }
  function substitute(index: number, exerciseId: string) {
    if (!exerciseId) return;
    const previous = session.exercises[index];
    try {
      const next = replaceSessionExercise(session, index, exerciseId, profile);
      if (
        hasPendingExerciseData(previous) &&
        !window.confirm(
          'Ya ingresaste datos sin confirmar. Al cambiar el ejercicio se borrarán esos valores pendientes. ¿Cambiar de todas formas?',
        )
      )
        return;
      onChange(next);
      setSubstituting(null);
      setError('');
      setExerciseStatus(`Ejercicio cambiado a ${getExercise(exerciseId).name} para esta sesión.`);
      requestAnimationFrame(() => document.getElementById(`exercise-${index}`)?.focus());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo cambiar el ejercicio.');
    }
  }

  function selectMethod(exerciseIndex: number, method: TrainingMethod) {
    try {
      const current = session.exercises[exerciseIndex].prescription.method ?? 'standard';
      if (current !== 'standard' && method !== 'standard' && current !== method) {
        throw new Error(
          'Volvé a Tradicional antes de elegir otro método especial, mientras el ejercicio siga sin datos.',
        );
      }
      const next = applyTrainingMethod(
        method,
        session,
        exerciseIndex,
        profile,
        history,
        Date.now(),
        reservedWalkMinutes,
      );
      onChange(next);
      setSubstituting(null);
      setError('');
      setMethodStatus(
        `${METHOD_INFO[method].name} aplicado. Revisá las metas de cada tramo y elegí tu carga; los resultados siguen vacíos.`,
      );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'No se pudo cambiar el método de este ejercicio.',
      );
    }
  }

  return (
    <div className="stack workout-screen">
      <p className="sr-only" role="status">
        {exerciseStatus}
      </p>
      <button className="button ghost back-button" onClick={onClose}>
        <ArrowLeft size={18} aria-hidden="true" />
        Volver · conservar sesión
      </button>
      <header className="section-heading">
        <div>
          <p className="eyebrow">{paused ? 'SESIÓN EN PAUSA' : 'MODO ENTRENAMIENTO'}</p>
          <h1>{session.name}</h1>
          <p className="muted">Una serie a la vez. Registrá lo que realmente hiciste.</p>
        </div>
      </header>
      {session.recoveryOverride && (
        <div className="notice stack">
          <p role="status">
            Elegiste entrenar pese a la recomendación de descanso.{' '}
            {session.recoveryMode === 'full'
              ? 'Sesión con todas las series del plan.'
              : 'La sesión empezó con una serie por ejercicio y RIR mínimo 4.'}{' '}
            Puede superar tu presupuesto semanal orientativo. Podés pausar o terminar cuando
            quieras; detenete si aparece dolor o malestar.
          </p>
          {session.recoveryMode !== 'full' && plannedDay && (
            <button
              className="button secondary"
              disabled={walkSaving || finishing}
              onClick={() => {
                try {
                  const restored = restorePlannedSets(session, plannedDay);
                  onChange(restored);
                  setError('');
                  setExerciseStatus(
                    'Se agregaron las series pendientes del plan. Tus registros se conservaron.',
                  );
                } catch (cause) {
                  setError(
                    cause instanceof Error ? cause.message : 'No se pudieron restaurar las series.',
                  );
                }
              }}
            >
              Usar todas las series del plan
            </button>
          )}
        </div>
      )}
      <div className="card session-summary">
        <div>
          <span className="muted">
            <Clock3 size={16} aria-hidden="true" /> Tiempo activo
          </span>
          <strong className="metric" aria-label="Tiempo activo de sesión">
            {clock(seconds)}
          </strong>
        </div>
        <div>
          <span className="muted">Series completadas</span>
          <strong className="metric">
            {completed}
            <small> / {sets.length}</small>
          </strong>
        </div>
        <button className="button secondary" onClick={pauseResume}>
          {paused ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
          {paused ? 'Continuar' : 'Pausar'}
        </button>
      </div>
      {session.idlePausedAt !== undefined && (
        <IdleSessionNotice
          disabled={finishing || walkSaving}
          onContinue={() => {
            setEditingTime(false);
            onResume();
          }}
          onFinish={() => void finish(true)}
        />
      )}
      {paused && session.idlePausedAt === undefined && (
        <p className="notice" role="status">
          Sesión en pausa. Continuá para registrar series. Tu borrador se conserva en este
          dispositivo.
        </p>
      )}
      {needsTimingReview(session, now) && session.idlePausedAt === undefined && (
        <div className="notice stack" role="status">
          <p>
            Esta sesión lleva más de 3 horas o empezó otro día. Si olvidaste finalizarla, corregí
            los minutos y cuándo terminaste. No vamos a estimar ese tiempo por vos.
          </p>
          <button
            className="button secondary"
            disabled={editingTime || finishing || walkSaving}
            onClick={() => void finish(true)}
          >
            Revisar tiempo y finalizar
          </button>
        </div>
      )}
      {hasPain && (
        <div className="notice danger" role="alert">
          <ShieldAlert size={20} aria-hidden="true" />
          <p>
            Registraste molestias. Interrumpí el ejercicio que provoca dolor; no lo uses para buscar
            un aumento de carga. Ante dolor, mareos o malestar inusual, detené la sesión y consultá
            a un profesional.
          </p>
        </div>
      )}
      {error && (
        <p className="notice danger" role="alert">
          {error}
        </p>
      )}
      {methodStatus && (
        <p className="notice" role="status">
          {methodStatus}
        </p>
      )}
      <div className="notice">
        <strong>RIR = repeticiones en reserva.</strong> RIR 2 significa que estimás que podrías
        hacer dos repeticiones más con buena técnica. 0 kg indica peso corporal o sin carga externa;
        no ingreses tu peso corporal.
      </div>

      <SupersetControls
        session={session}
        profile={profile}
        history={history}
        reserved={reservedWalkMinutes}
        onChange={onChange}
      />
      {session.exercises.map((entry, exerciseIndex) => {
        const exercise = getExercise(entry.exerciseId);
        const prescription = entry.prescription;
        const currentMethod = prescription.method ?? 'standard';
        const specialMethod = currentMethod !== 'standard';
        const desiredMethod = pendingMethods[entry.exerciseId] ?? currentMethod;
        const methodSwitch =
          specialMethod && desiredMethod !== currentMethod && desiredMethod !== 'standard';
        const availability = methodSwitch
          ? {
              allowed: false,
              reason:
                'Volvé a Tradicional antes de elegir otro método especial, mientras el ejercicio siga sin datos.',
            }
          : methodAvailability(
              desiredMethod,
              session,
              exerciseIndex,
              profile,
              history,
              now,
              reservedWalkMinutes,
            );
        const base = entry.basePrescription ?? prescription;
        const previewPrescription = {
          ...base,
          method: desiredMethod,
          sets: desiredMethod === 'ladder' ? 5 : base.sets,
          rir: desiredMethod === 'standard' ? base.rir : Math.max(3, base.rir),
        };
        const recommendation = recommendProgression(
          entry.exerciseId,
          { ...prescription, sets: entry.sets.length },
          history,
        );
        const extraSetBudget = checkAdditionalSet(
          session,
          exerciseIndex,
          profile,
          history,
          now,
          reservedWalkMinutes,
        );
        const previousSession = [...history]
          .filter(
            (item) =>
              item.status === 'finished' &&
              item.exercises.some(
                (candidate) =>
                  candidate.exerciseId === entry.exerciseId &&
                  candidate.sets.some((set) => set.completed),
              ),
          )
          .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
        const previous = previousSession?.exercises.find(
          (item) => item.exerciseId === entry.exerciseId,
        );
        const alternatives = sessionAlternatives(session, exerciseIndex, profile);
        const replacementBlock = substitutionBlock(session, exerciseIndex);
        const exerciseComplete = isExerciseComplete(entry);
        const collapsed = exerciseComplete && !expandedExercises[entry.exerciseId];
        const completedSets = entry.sets.filter((set) => set.completed).length;
        const addButton = (
          <button
            className={collapsed ? 'button secondary quick-add' : 'button secondary'}
            disabled={!extraSetBudget.allowed}
            aria-describedby={
              extraSetBudget.reason ? `extra-set-budget-${exerciseIndex}` : undefined
            }
            onClick={() => addSeries(exerciseIndex)}
          >
            <Plus size={17} aria-hidden="true" />
            Agregar serie
          </button>
        );
        return (
          <section
            className={`card stack workout-exercise ${exerciseComplete ? 'exercise-completed' : ''} ${collapsed ? 'is-collapsed' : ''}`}
            key={`${exerciseIndex}-${entry.exerciseId}`}
            aria-labelledby={`exercise-${exerciseIndex}`}
          >
            <div className="section-heading">
              <ExerciseThumbnail exercise={exercise} />
              <div>
                <p className="eyebrow">EJERCICIO {String(exerciseIndex + 1).padStart(2, '0')}</p>
                <h2 id={`exercise-${exerciseIndex}`} tabIndex={-1}>
                  {exercise.name}
                </h2>
                <p className="muted">
                  {exercise.primary.map((muscle) => MUSCLE_LABELS[muscle]).join(' · ')}
                  {exercise.secondary.length > 0 &&
                    ` + ${exercise.secondary.map((muscle) => MUSCLE_LABELS[muscle]).join(', ')}`}
                </p>
              </div>
            </div>
            <div className="exercise-summary">
              <span className={`exercise-progress ${exerciseComplete ? 'done' : ''}`}>
                {exerciseComplete && <Check size={18} aria-hidden="true" />}
                {exerciseComplete ? 'Completado' : completedSets ? 'En curso' : 'Pendiente'} ·{' '}
                {completedSets}/{entry.sets.length}{' '}
                {currentMethod === 'ladder' ? 'miniseries' : 'series'}
              </span>
              {exerciseComplete && (
                <div className="completed-actions">
                  <button
                    className="button secondary exercise-expand"
                    aria-expanded={!collapsed}
                    aria-controls={`exercise-body-${exerciseIndex}`}
                    aria-label={`${collapsed ? 'Ver' : 'Ocultar'} series de ${exercise.name}`}
                    onClick={() =>
                      setExpandedExercises((previous) => ({
                        ...previous,
                        [entry.exerciseId]: collapsed,
                      }))
                    }
                  >
                    {collapsed ? 'Ver series' : 'Ocultar series'}
                    <ChevronDown size={18} aria-hidden="true" />
                  </button>
                  {collapsed && extraSetBudget.allowed && addButton}
                </div>
              )}
            </div>
            <div
              id={`exercise-body-${exerciseIndex}`}
              className="stack exercise-body"
              hidden={collapsed}
            >
              <div className="exercise-change-action">
                <button
                  className="button secondary"
                  aria-label={`Cambiar ejercicio: ${exercise.name}`}
                  aria-expanded={substituting === entry.exerciseId}
                  aria-controls={`exercise-replacement-${exerciseIndex}`}
                  aria-describedby={
                    replacementBlock ? `replacement-block-${exerciseIndex}` : undefined
                  }
                  disabled={Boolean(replacementBlock)}
                  onClick={() =>
                    setSubstituting(substituting === entry.exerciseId ? null : entry.exerciseId)
                  }
                >
                  <Repeat2 size={18} aria-hidden="true" /> Cambiar ejercicio
                </button>
                {replacementBlock && (
                  <p className="fine-print" id={`replacement-block-${exerciseIndex}`}>
                    {replacementBlock}
                  </p>
                )}
              </div>
              {substituting === entry.exerciseId && (
                <ExerciseReplacement
                  id={`exercise-replacement-${exerciseIndex}`}
                  name={exercise.name}
                  options={alternatives}
                  disabled={Boolean(replacementBlock)}
                  onSelect={(id) => substitute(exerciseIndex, id)}
                  onClose={() => {
                    setSubstituting(null);
                    requestAnimationFrame(() =>
                      document.getElementById(`exercise-${exerciseIndex}`)?.focus(),
                    );
                  }}
                />
              )}
              <div className="chip-group">
                <span className="tag">
                  {entry.sets.length} {currentMethod === 'ladder' ? 'miniseries' : 'series'}
                </span>
                <span className={`tag ${specialMethod ? 'lime' : ''}`}>
                  {METHOD_INFO[currentMethod].name}
                </span>
                <span className="tag">
                  {specialMethod
                    ? 'Metas por tramo'
                    : `${prescription.repsMin}–${prescription.repsMax} ${exercise.unit === 'seconds' ? 'segundos' : 'repeticiones'}`}
                </span>
                <span className="tag">RIR {prescription.rir}</span>
                <span className="tag">
                  {specialMethod ? 'Descanso por tramo' : `${prescription.restSeconds}s descanso`}
                </span>
              </div>
              {currentMethod === 'superset' ? (
                <p className="notice">
                  Superserie con {getExercise(prescription.supersetPartnerId!).name}. Seguí el orden
                  del bloque Superseries; cambiá la pareja sólo desde ese bloque.
                </p>
              ) : (
                <details className="method-selector" open={specialMethod || undefined}>
                  <summary className="method-selector-summary">
                    <span>
                      <span className="eyebrow">ELEGIR MÉTODO OPCIONAL</span>
                      <strong>Métodos · {METHOD_INFO[currentMethod].name}</strong>
                    </span>
                    <ChevronDown size={18} aria-hidden="true" />
                  </summary>
                  <div className="stack method-selector-content">
                    <label className="field">
                      Método para {exercise.name}
                      <select
                        value={desiredMethod}
                        disabled={paused}
                        onChange={(event) => {
                          setPendingMethods((previous) => ({
                            ...previous,
                            [entry.exerciseId]: event.target.value as TrainingMethod,
                          }));
                          setMethodStatus('');
                        }}
                      >
                        {(['standard', 'ladder', 'bilbo', 'tempo'] as const).map((method) => (
                          <option value={method} key={method}>
                            {METHOD_INFO[method].name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <p className="muted">{METHOD_INFO[desiredMethod].summary}</p>
                    <div
                      className="method-preview"
                      aria-label={`Vista previa de ${METHOD_INFO[desiredMethod].name}`}
                    >
                      {Array.from({ length: previewPrescription.sets }, (_, index) => {
                        const target = getSetTarget(previewPrescription, index);
                        return (
                          <div className="method-step" key={index}>
                            <span>{target.label}</span>
                            <strong>
                              {target.repsMin === target.repsMax
                                ? target.repsMin
                                : `${target.repsMin}–${target.repsMax}`}{' '}
                              <small>{exercise.unit === 'seconds' ? 's' : 'rep'}</small>
                            </strong>
                            <small>{target.restSeconds}s descanso</small>
                          </div>
                        );
                      })}
                    </div>
                    <details className="technique-details">
                      <summary>
                        Cómo usar este método
                        <ChevronDown size={16} aria-hidden="true" />
                      </summary>
                      <ol>
                        {METHOD_INFO[desiredMethod].instructions.map((instruction) => (
                          <li key={instruction}>{instruction}</li>
                        ))}
                      </ol>
                    </details>
                    <p
                      id={`method-availability-${exerciseIndex}`}
                      className={
                        desiredMethod !== currentMethod && !availability.allowed
                          ? 'notice'
                          : 'fine-print'
                      }
                    >
                      {desiredMethod === currentMethod
                        ? `En uso: ${METHOD_INFO[currentMethod].name}. Cambiar un método sólo es posible antes de ingresar datos del ejercicio.`
                        : availability.reason}
                    </p>
                    {desiredMethod !== currentMethod && (
                      <p className="fine-print">
                        Vista previa: se reemplazarán las series de este ejercicio por{' '}
                        {previewPrescription.sets} tramos, sin añadirlas a las anteriores. No se
                        calcula ni se aumenta la carga.
                      </p>
                    )}
                    <button
                      className="button secondary"
                      aria-describedby={`method-availability-${exerciseIndex}`}
                      disabled={paused || desiredMethod === currentMethod || !availability.allowed}
                      onClick={() => selectMethod(exerciseIndex, desiredMethod)}
                    >
                      Aplicar método
                    </button>
                    {specialMethod && (
                      <p className="fine-print">
                        Para sustituir el ejercicio, primero volvé a Tradicional mientras no haya
                        datos ingresados. Las metas no son repeticiones registradas.
                      </p>
                    )}
                  </div>
                </details>
              )}
              <details className="technique-details">
                <summary>
                  Técnica y seguridad
                  <ChevronDown size={16} aria-hidden="true" />
                </summary>
                <ol>
                  {exercise.instructions.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
                <p>
                  <strong>Evitá:</strong> {exercise.mistakes.join(' · ')}
                </p>
                <p className="muted">{exercise.safety}</p>
              </details>
              {exerciseGuides[entry.exerciseId]?.counting && (
                <p className="notice exercise-counting">
                  {exerciseGuides[entry.exerciseId].counting}
                </p>
              )}
              <div className="previous-performance">
                <p className="eyebrow">ÚLTIMA VEZ</p>
                {previous && previousSession ? (
                  <p>
                    {new Date(previousSession.startedAt).toLocaleDateString('es-AR', {
                      day: 'numeric',
                      month: 'short',
                    })}{' '}
                    ·{' '}
                    <span className="tag">
                      {METHOD_INFO[previous.prescription.method ?? 'standard'].name}
                    </span>{' '}
                    {previous.sets
                      .filter((set) => set.completed)
                      .map(
                        (set) =>
                          `${set.weight} kg × ${set.reps}${exercise.unit === 'seconds' ? ' s' : ''}`,
                      )
                      .join(' / ')}
                  </p>
                ) : (
                  <p className="muted">
                    Todavía no hay registros. Elegí una carga cómoda para aprender la técnica.
                  </p>
                )}
              </div>
              <div className={`notice ${recommendation.action === 'reduce' ? 'danger' : ''}`}>
                <div>
                  <strong>
                    {recommendation.action === 'increase'
                      ? 'Podés revisar un aumento'
                      : recommendation.action === 'reduce'
                        ? 'Priorizá la recuperación'
                        : recommendation.action === 'learn'
                          ? 'Primera referencia'
                          : 'Consolidá tu rendimiento'}
                  </strong>
                  <p>{recommendation.reason}</p>
                  {recommendation.suggestedWeight !== undefined && (
                    <p>
                      Sugerencia: <strong>{recommendation.suggestedWeight} kg</strong>. Ajustala al
                      equipo disponible.
                    </p>
                  )}
                </div>
                {recommendation.suggestedWeight !== undefined && !hasPain && (
                  <button
                    className="button secondary"
                    disabled={paused || entry.sets.every((set) => set.completed)}
                    onClick={() => {
                      const suggestedWeight = recommendation.suggestedWeight;
                      if (suggestedWeight === undefined) return;
                      changeExercise(exerciseIndex, {
                        ...entry,
                        sets: entry.sets.map((set) =>
                          set.completed ? set : { ...set, weight: suggestedWeight },
                        ),
                      });
                    }}
                  >
                    Usar sugerencia
                  </button>
                )}
              </div>

              <div className="stack set-list">
                {entry.sets.map((set, setIndex) => {
                  const target = getSetTarget(prescription, setIndex);
                  if (currentMethod === 'superset')
                    target.restSeconds = supersetRest(session, exerciseIndex);
                  return (
                    <div
                      key={set.id}
                      id={`set-${set.id}`}
                      tabIndex={-1}
                      className={`workout-set ${set.completed ? 'completed' : ''}`}
                    >
                      <div className={`set-target ${specialMethod ? 'special' : ''}`}>
                        <strong>
                          {target.label}
                          {!specialMethod && setIndex >= prescription.sets ? ' · Extra' : ''}
                        </strong>
                        {set.completed && (
                          <span className="set-status">
                            <Check size={14} aria-hidden="true" /> Completada
                          </span>
                        )}
                        <span>
                          Meta:{' '}
                          {target.repsMin === target.repsMax
                            ? target.repsMin
                            : `${target.repsMin}–${target.repsMax}`}{' '}
                          {exercise.unit === 'seconds' ? 's' : 'rep'} · RIR {prescription.rir} ·
                          descanso {target.restSeconds}s
                        </span>
                      </div>
                      <div className="set-number">
                        <span className="eyebrow">SERIE</span>
                        <strong>{setIndex + 1}</strong>
                      </div>
                      <label className="field">
                        kg
                        <SetNumberInput
                          label={`${exercise.name}, serie ${setIndex + 1}, peso en kg`}
                          value={set.weight}
                          max={1000}
                          disabled={paused}
                          emptyZero
                          placeholder="0"
                          onValueChange={(weight) => changeSet(exerciseIndex, setIndex, { weight })}
                        />
                      </label>
                      <label className="field">
                        {exercise.unit === 'seconds' ? 'Segundos' : 'Reps'}
                        <SetNumberInput
                          label={`${exercise.name}, serie ${setIndex + 1}, ${exercise.unit === 'seconds' ? 'segundos' : 'repeticiones'}`}
                          value={set.reps}
                          min={1}
                          max={300}
                          integer
                          disabled={paused}
                          emptyZero
                          placeholder="—"
                          onValueChange={(reps) => changeSet(exerciseIndex, setIndex, { reps })}
                        />
                      </label>
                      <label className="field">
                        RIR
                        <SetNumberInput
                          label={`${exercise.name}, serie ${setIndex + 1}, RIR`}
                          value={set.rir}
                          max={10}
                          integer
                          disabled={paused}
                          onValueChange={(rir) => changeSet(exerciseIndex, setIndex, { rir })}
                        />
                      </label>
                      <button
                        className={`icon-button complete-set ${set.completed ? 'active' : ''}`}
                        disabled={paused}
                        aria-pressed={set.completed}
                        aria-label={`${set.completed ? 'Desmarcar' : 'Completar'} serie ${setIndex + 1} de ${exercise.name}`}
                        onClick={() => completeSet(exerciseIndex, setIndex)}
                      >
                        {set.completed ? (
                          <Check size={22} strokeWidth={3} aria-hidden="true" />
                        ) : (
                          <Circle size={22} aria-hidden="true" />
                        )}
                      </button>
                      <div className="set-flags">
                        <label className="check-label">
                          <input
                            type="checkbox"
                            disabled={paused}
                            checked={set.technique}
                            onChange={(event) =>
                              changeSet(exerciseIndex, setIndex, {
                                technique: event.target.checked,
                              })
                            }
                          />
                          Buena técnica
                        </label>
                        <label className="check-label">
                          <input
                            type="checkbox"
                            disabled={paused}
                            checked={set.pain}
                            onChange={(event) =>
                              changeSet(exerciseIndex, setIndex, { pain: event.target.checked })
                            }
                          />
                          Sentí molestia
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="form-actions">
                {!collapsed && addButton}
                <button
                  className="button ghost"
                  disabled={
                    paused ||
                    specialMethod ||
                    entry.sets.length <= 1 ||
                    entry.sets[entry.sets.length - 1].completed
                  }
                  onClick={() =>
                    changeExercise(exerciseIndex, { ...entry, sets: entry.sets.slice(0, -1) })
                  }
                >
                  <Minus size={17} aria-hidden="true" />
                  Quitar última
                </button>
              </div>
            </div>
            {extraSetBudget.reason && (!collapsed || extraSetBudget.allowed) && (
              <p className="fine-print set-guidance" id={`extra-set-budget-${exerciseIndex}`}>
                {extraSetBudget.reason}
              </p>
            )}
          </section>
        );
      })}

      {walk && (
        <WalkCard
          key={`${session.planId}-${session.dayId}-${walkDate}`}
          walk={walk}
          planId={session.planId}
          dayId={session.dayId}
          date={walkDate}
          cardio={cardio}
          onComplete={onWalk}
          onRemove={onRemoveWalk}
          disabled={paused}
          saving={walkSaving}
          saveError={walkSaveError}
          onRetry={onRetryWalkSave}
        />
      )}

      <StretchingCard selection={sessionStretches(session, profile)} mode="performed" />

      <section className="card stack">
        <div>
          <p className="eyebrow">ANTES DE CERRAR</p>
          <h2>¿Cómo se sintió?</h2>
        </div>
        <label className="field">
          Dificultad percibida de la sesión
          <select
            value={session.difficulty}
            onChange={(event) => onChange({ ...session, difficulty: Number(event.target.value) })}
          >
            <option value={0}>Sin registrar</option>
            {Array.from({ length: 10 }, (_, index) => index + 1).map((value) => (
              <option key={value} value={value}>
                {value} / 10
                {value <= 3
                  ? ' · fácil'
                  : value <= 6
                    ? ' · moderada'
                    : value <= 8
                      ? ' · exigente'
                      : ' · muy exigente'}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Molestias durante la sesión
          <textarea
            rows={3}
            maxLength={1000}
            value={session.discomfort}
            onChange={(event) => onChange({ ...session, discomfort: event.target.value })}
            placeholder="Dejá vacío si no hubo molestias. Si las hubo, indicá dónde y en qué ejercicio."
          />
        </label>
        <button
          className="button"
          disabled={editingTime || finishing || walkSaving}
          onClick={() => void finish()}
        >
          <Save size={19} aria-hidden="true" />
          Finalizar y guardar
        </button>
        <button
          className="button secondary"
          disabled={editingTime || finishing || walkSaving}
          onClick={() => void finish(true)}
        >
          Corregir duración y horario
        </button>
        {editingTime && (
          <div id="finish-session-time">
            <SessionTimingEditor
              session={session}
              finishing
              onSave={submitFinish}
              onCancel={() => setEditingTime(false)}
            />
          </div>
        )}
        <p className="muted">
          Se guardan las series completadas. Podés finalizar una sesión parcial sin perder lo
          realizado.
        </p>
      </section>

      {session.restEndsAt && !paused && (
        <aside
          className={`rest-timer ${rest === 0 ? 'finished' : ''}`}
          aria-label="Cronómetro de descanso"
        >
          <Timer size={22} aria-hidden="true" />
          <div>
            <span className="eyebrow">{rest === 0 ? 'DESCANSO COMPLETO' : 'RECUPERÁ EL AIRE'}</span>
            <strong className="timer-digits">{clock(rest)}</strong>
          </div>
          <button
            className="button secondary"
            onClick={() =>
              onChange({
                ...session,
                restEndsAt: Math.max(Date.now(), session.restEndsAt ?? 0) + 30000,
              })
            }
          >
            +30 s
          </button>
          <button
            className="icon-button"
            aria-label="Cerrar cronómetro de descanso"
            onClick={() => onChange({ ...session, restEndsAt: undefined })}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </aside>
      )}
    </div>
  );
}
