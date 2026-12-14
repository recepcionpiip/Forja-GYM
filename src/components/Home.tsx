import { useState } from 'react';
import {
  CalendarDays,
  Check,
  RotateCcw,
  ArrowRight,
  ArrowUpRight,
  Flame,
  Clock3,
  Dumbbell,
  Activity,
  ShieldCheck,
  Target,
  WifiOff,
} from 'lucide-react';
import type { AppData, PlanDay } from '../domain/types';
import { GOAL_LABELS } from '../domain/types';
import { calculateSessionVolume } from '../domain/engine';
import { trainingContinuation } from '../domain/continuation';
import { completedSets, formatDate, startOfWeek, localDate } from '../domain/metrics';
import BodyMap from './BodyMap';
import { MovementDialog } from './ExerciseGuide';
export default function Home({
  data,
  onProfile,
  onRoutines,
  onStart,
  onChooseDay,
  onResume,
  onProgress,
}: {
  data: AppData;
  onProfile: () => void;
  onRoutines: () => void;
  onStart: (d: PlanDay) => void;
  onChooseDay: (day?: PlanDay) => Promise<boolean>;
  onResume: () => void;
  onProgress: () => void;
}) {
  const profile = data.profile;
  const { plan, strength, last, next, needsChoice, chosen, suggested } = trainingContinuation(data);
  const [choosing, setChoosing] = useState(false);
  const [choiceState, setChoiceState] = useState<'idle' | 'saving' | 'failed'>('idle');
  async function selectDay(day?: PlanDay) {
    setChoiceState('saving');
    const saved = await onChooseDay(day);
    setChoiceState(saved ? 'idle' : 'failed');
    if (saved) setChoosing(false);
  }
  const draftDay = data.draft
    ? data.plans
        .find((p) => p.id === data.draft!.planId)
        ?.days.find((d) => d.id === data.draft!.dayId)
    : undefined;
  const displayedDay = data.draft ? draftDay : next;
  const week = data.sessions.filter((s) => new Date(s.finishedAt!) >= startOfWeek());
  const attended = new Set(week.map((s) => localDate(new Date(s.startedAt))));
  return (
    <div className="stack home">
      <div className="home-greeting">
        <div>
          <p className="eyebrow">
            {new Date()
              .toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })
              .toUpperCase()}
          </p>
          <h1>
            {profile ? `Vamos, ${profile.name.split(' ')[0]}` : 'Tu mejor versión'}
            <span>.</span>
          </h1>
          <p className="muted">
            {profile
              ? 'Cada repetición tiene un propósito.'
              : 'Se construye. Una repetición a la vez.'}
          </p>
        </div>
        <div className="streak-mark">
          <Flame size={25} />
          <span>
            FORJÁ
            <br />
            TU CAMINO
          </span>
        </div>
      </div>
      <section className="hero">
        <div className="hero-copy">
          <div className="hero-label">
            <span className="pulse-dot" />
            {data.draft
              ? 'TU SESIÓN TE ESPERA'
              : profile
                ? 'TU PRÓXIMO ENTRENAMIENTO'
                : 'ENTRENÁ CON INTENCIÓN'}
          </div>
          <h2>
            {data.draft ? (
              data.draft.name
            ) : next ? (
              next.name
            ) : needsChoice ? (
              'Elegí tu próxima sesión'
            ) : (
              <>
                La fuerza
                <br />
                empieza <em>en vos.</em>
              </>
            )}
          </h2>
          <p>
            {data.draft
              ? 'Tu progreso está guardado. Continuá desde donde lo dejaste.'
              : next
                ? chosen
                  ? `Elegiste el día ${strength.indexOf(next) + 1} de ${strength.length}. Al terminar, seguís desde acá.`
                  : last
                    ? `Seguís después de ${last.name}. Sesión ${strength.indexOf(next) + 1} de ${strength.length} de tu rutina.`
                    : `${plan?.split}. Día 1 de ${strength.length} de tu rutina.`
                : needsChoice
                  ? `Tu última sesión fue ${last!.name}. Cambió tu rutina. Elegí por dónde seguir.`
                  : 'Un plan propio. Progreso real. Todo lo que necesitás para empezar y seguir, a tu ritmo.'}
          </p>
          <div className="hero-meta">
            {displayedDay ? (
              <>
                <span>
                  <Dumbbell size={16} />
                  {data.draft?.exercises.length ?? displayedDay.exercises.length} ejercicios
                </span>
                <span>
                  <Clock3 size={16} />
                  {displayedDay.estimatedMinutes} min
                </span>
                <span>
                  <Target size={16} />
                  {profile?.level === 'beginner' ? 'Construí tu base' : 'Entrená con foco'}
                </span>
              </>
            ) : (
              <>
                <span>
                  <ShieldCheck size={16} /> Tus datos, con vos
                </span>
                <span>
                  <WifiOff size={16} /> También offline
                </span>
              </>
            )}
          </div>
          <div className="session-actions">
            <button
              className="button"
              onClick={
                data.draft
                  ? onResume
                  : next
                    ? () => onStart(next)
                    : profile
                      ? onRoutines
                      : onProfile
              }
            >
              {data.draft
                ? 'Continuar entrenamiento'
                : next
                  ? 'Empezar sesión'
                  : needsChoice
                    ? 'Elegir sesión en Rutinas'
                    : profile
                      ? 'Crear mi rutina'
                      : 'Crear mi perfil'}
              <ArrowRight size={20} />
            </button>
            {!data.draft && (strength.length > 1 || needsChoice || chosen) && (
              <button
                className="button secondary change-day"
                aria-haspopup="dialog"
                onClick={() => {
                  setChoiceState('idle');
                  setChoosing(true);
                }}
              >
                <CalendarDays size={18} aria-hidden="true" /> Cambiar día
              </button>
            )}
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="art-word">FORJA</div>
          <svg viewBox="0 0 320 320">
            <g transform="rotate(-30 160 160)" fill="#80b2ff">
              <rect x="43" y="148" width="234" height="24" rx="8" />
              <rect x="55" y="101" width="25" height="118" rx="7" />
              <rect x="84" y="83" width="35" height="154" rx="10" />
              <rect x="201" y="83" width="35" height="154" rx="10" />
              <rect x="240" y="101" width="25" height="118" rx="7" />
            </g>
          </svg>
          <span>BUILT BY YOU.</span>
        </div>
      </section>
      {choosing && !data.draft && plan && (
        <MovementDialog
          id="choose-workout"
          title="Elegí tu próxima sesión"
          eyebrow="TU RUTINA"
          dialogLabel="Cambiar día"
          closeLabel="Cerrar selector de día"
          subtitle="Para empezar de nuevo, elegí el día 1. Tu historial se conserva."
          onClose={() => setChoosing(false)}
        >
          <div className="day-choices">
            {choiceState === 'saving' && <p role="status">Guardando el día elegido…</p>}
            {choiceState === 'failed' && (
              <p role="alert">No se pudo guardar el día. Volvé a intentarlo.</p>
            )}
            {strength.map((day, index) => (
              <button
                key={day.id}
                disabled={choiceState === 'saving'}
                className="button secondary day-choice"
                aria-pressed={next?.id === day.id}
                onClick={() => selectDay(day)}
              >
                <span>
                  <strong>
                    Día {index + 1} · {day.name}
                  </strong>
                  <small>
                    {day.exercises.length} ejercicios · {day.estimatedMinutes} min
                  </small>
                </span>
                {next?.id === day.id && <Check size={20} aria-hidden="true" />}
              </button>
            ))}
            {chosen && (
              <button
                className="button ghost"
                disabled={choiceState === 'saving'}
                onClick={() => selectDay()}
              >
                <RotateCcw size={17} aria-hidden="true" />
                {suggested ? `Volver al orden automático · ${suggested.name}` : 'Quitar elección'}
              </button>
            )}
          </div>
        </MovementDialog>
      )}
      <div className="stats-grid">
        <div className="stat">
          <span>
            <Dumbbell size={15} /> Esta semana
          </span>
          <strong>
            {week.length}
            <em> / {strength.length || '—'}</em>
          </strong>
          <small>sesiones registradas / planificadas</small>
        </div>
        <div className="stat">
          <span>
            <Activity size={15} /> Trabajo acumulado
          </span>
          <strong>
            {completedSets(week)}
            <em> series</em>
          </strong>
          <small>completadas esta semana</small>
        </div>
        <div className="stat">
          <span>
            <Clock3 size={15} /> Tiempo para vos
          </span>
          <strong>
            {Math.round(week.reduce((sum, s) => sum + s.elapsedSeconds, 0) / 60)}
            <em> min</em>
          </strong>
          <small>de entrenamiento esta semana</small>
        </div>
      </div>
      <div className="home-bottom">
        <section className="card week-card">
          <div className="section-heading">
            <div>
              <p className="eyebrow">LA CONSTANCIA SE CONSTRUYE</p>
              <h2>Tu semana, en movimiento</h2>
            </div>
            <button className="icon-button" aria-label="Ver rutinas" onClick={onRoutines}>
              <ArrowUpRight />
            </button>
          </div>
          <div className="week-strip">
            {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((label, i) => {
              const day = startOfWeek();
              day.setDate(day.getDate() + i);
              const done = attended.has(localDate(day)),
                today = localDate(day) === localDate(),
                scheduled = plan?.days.find((d) => d.weekday === i);
              return (
                <div
                  className={`week-day ${done ? 'done' : ''} ${today ? 'today' : ''}`}
                  key={i}
                  aria-label={`${day.toLocaleDateString('es-AR', { weekday: 'long' })}: ${done ? 'entrenado' : scheduled?.kind === 'strength' ? 'fuerza programada' : 'recuperación o descanso'}`}
                >
                  <span>{label}</span>
                  <b>{done ? '✓' : day.getDate()}</b>
                  <i className={scheduled?.kind === 'strength' ? 'scheduled' : ''} />
                </div>
              );
            })}
          </div>
          <div className="week-legend">
            <span>
              <i /> Fuerza programada
            </span>
            <span>
              <i /> Sesión registrada
            </span>
          </div>
          <div className="goal-note">
            <Target size={22} />
            <div>
              <small>TU NORTE</small>
              <p>
                {profile ? GOAL_LABELS[profile.goal] : 'Un objetivo personal, un plan posible.'}
              </p>
            </div>
          </div>
        </section>
        <section className="card stimulus-card">
          <div className="section-heading">
            <div>
              <p className="eyebrow">CADA MÚSCULO CUENTA</p>
              <h2>Tu estímulo semanal</h2>
            </div>
            <button className="icon-button" aria-label="Ver progreso" onClick={onProgress}>
              <ArrowUpRight />
            </button>
          </div>
          <div className="stimulus-content">
            <BodyMap compact volume={calculateSessionVolume(week)} />
            <div>
              <p className="muted">
                {week.length
                  ? 'Así se distribuyeron tus series completadas.'
                  : 'Tu mapa se activa cuando completás tu primer entrenamiento.'}
              </p>
              <p className="fine-print">
                Estimación de trabajo directo e indirecto. No mide recuperación.
              </p>
            </div>
          </div>
        </section>
      </div>
      <div className="bottom-note">
        <ShieldCheck size={17} />
        <span>
          {last ? `Última sesión: ${formatDate(last.startedAt)}. ` : ''}Tu proceso es personal.
          Comparate con tu versión de ayer.
        </span>
        <span className="wordmark-small">FORJA / GYM</span>
      </div>
    </div>
  );
}
