import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CalendarDays, Clock3, Leaf, RefreshCw, ChevronDown } from 'lucide-react';
import {
  calculatePlanVolume,
  calculatePlanVolumeBreakdown,
  getProgramReview,
  cardioAdvice,
} from '../domain/engine';
import { getExercise } from '../domain/exercises';
import { METHOD_INFO } from '../domain/methods';
import {
  MUSCLES,
  MUSCLE_LABELS,
  type AppData,
  type CardioLog,
  type PlanDay,
  type Profile,
} from '../domain/types';
import { formatDate, localDate } from '../domain/metrics';
import BodyMap from './BodyMap';
import WalkCard from './WalkCard';
import StretchingCard from './StretchingCard';
import { dayStretches } from '../domain/stretching';
import ExerciseThumbnail from './ExerciseGuide';
const weekdays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const levelNames = { beginner: 'Principiante', intermediate: 'Intermedio', advanced: 'Avanzado' };
const emphasisNames = {
  adaptation: 'Adaptación',
  strong: 'Fuerte',
  light: 'Liviano',
  recovery: 'Recuperación',
};
const volumeNumber = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 });
function prioritiesLabel(profile: Profile) {
  if (!profile.priorities.length) return 'Todo el cuerpo';
  if (
    profile.priorities.length === 4 &&
    ['cuadriceps', 'femorales', 'gluteos', 'gemelos'].every((muscle) =>
      profile.priorities.includes(muscle as (typeof MUSCLES)[number]),
    )
  )
    return 'Piernas y glúteos';
  return profile.priorities.map((muscle) => MUSCLE_LABELS[muscle]).join(', ');
}
export default function Routines({
  data,
  onStart,
  onGenerate,
  onWalk,
  onRemoveWalk,
  walkSaving,
  walkSaveError,
  onRetryWalkSave,
}: {
  data: AppData;
  onStart: (day: PlanDay) => void;
  onGenerate: (deload: boolean) => void;
  onWalk: (entry: CardioLog) => Promise<boolean>;
  onRemoveWalk: (id: string) => Promise<boolean>;
  walkSaving: boolean;
  walkSaveError: string;
  onRetryWalkSave: () => Promise<boolean>;
}) {
  const plan = data.plans.find((p) => p.id === data.activePlanId);
  const [today, setToday] = useState(() => localDate());
  useEffect(() => {
    let timer: number;
    const refreshDate = () => {
      setToday(localDate());
      window.clearTimeout(timer);
      const midnight = new Date();
      midnight.setHours(24, 0, 0, 50);
      timer = window.setTimeout(refreshDate, Math.max(1000, midnight.getTime() - Date.now()));
    };
    refreshDate();
    document.addEventListener('visibilitychange', refreshDate);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refreshDate);
    };
  }, []);
  const [open, setOpen] = useState<string | null>(
    plan?.days.find((day) => day.kind === 'strength')?.id ?? null,
  );
  const planHeading = useRef<HTMLHeadingElement>(null);
  const lastPlanId = useRef(plan?.id);
  useEffect(() => {
    if (plan?.id && lastPlanId.current !== plan.id) {
      setOpen(plan.days.find((day) => day.kind === 'strength')?.id ?? null);
      if (lastPlanId.current) planHeading.current?.focus();
    }
    lastPlanId.current = plan?.id;
  }, [plan?.id]);
  if (!plan)
    return (
      <div className="empty-state">
        <CalendarDays size={40} />
        <h1>Tu próximo paso, un plan.</h1>
        <p>Completá tu perfil y generá una rutina compatible con tu equipo y tu tiempo.</p>
        {data.profile && (
          <button className="button" onClick={() => onGenerate(false)}>
            Generar mi rutina <ArrowRight size={18} />
          </button>
        )}
      </div>
    );
  const review = getProgramReview(plan, data.sessions);
  const profileChanged = Boolean(
    data.profile && data.profile.updatedAt !== plan.profileSnapshot.updatedAt,
  );
  const volumeBreakdown = calculatePlanVolumeBreakdown(plan);
  const walkingUpdateAvailable = plan.walkingVersion !== 1;
  return (
    <div className="stack">
      <div className="page-title">
        <div>
          <p className="eyebrow">UN PLAN. MUCHAS PEQUEÑAS VICTORIAS.</p>
          <h1>
            Tus rutinas<span>.</span>
          </h1>
          <p className="muted">
            {plan.name} · desde el {formatDate(plan.createdAt)}
          </p>
        </div>
        <CalendarDays className="title-icon" />
      </div>
      {profileChanged && (
        <section
          className="profile-plan-notice stack"
          role="status"
          aria-labelledby="profile-plan-update-title"
        >
          <div className="section-heading">
            <div>
              <p className="eyebrow">CAMBIOS PENDIENTES DE APLICAR</p>
              <h2 id="profile-plan-update-title">Aplicá tu perfil actualizado</h2>
            </div>
            <RefreshCw size={23} aria-hidden="true" />
          </div>
          <p>
            Guardaste cambios en el perfil. Este plan sigue usando los datos de su versión anterior.
          </p>
          {data.profile && (
            <p className="muted">
              Perfil actual: {levelNames[data.profile.level]} · {data.profile.days} días disponibles
              · {data.profile.minutes} min · {prioritiesLabel(data.profile)}.
            </p>
          )}
          <button
            className="button"
            disabled={Boolean(data.draft)}
            onClick={() => onGenerate(false)}
          >
            Actualizar rutina con mi perfil
            <ArrowRight size={18} aria-hidden="true" />
          </button>
          <p className="fine-print">
            Crear una nueva versión conserva tus planes y sesiones anteriores.
            {data.draft && ' Finalizá o descartá la sesión en curso antes de actualizar.'}
          </p>
          {walkingUpdateAvailable && (
            <p className="fine-print">
              La nueva versión también revisará si hay tiempo y condiciones para incorporar una
              caminata al final de cada día.
            </p>
          )}
        </section>
      )}
      {!profileChanged && walkingUpdateAvailable && (
        <section
          className="profile-plan-notice stack"
          role="status"
          aria-labelledby="walking-update-title"
        >
          <div className="section-heading">
            <div>
              <p className="eyebrow">UNA NUEVA OPCIÓN PARA TU DÍA</p>
              <h2 id="walking-update-title">Tu rutina puede incorporar caminatas</h2>
            </div>
            <RefreshCw size={23} aria-hidden="true" />
          </div>
          <p>
            Este plan es anterior a las caminatas integradas. Una nueva versión revisará tu tiempo y
            limitaciones para proponer minutos al final del día, conservando el historial anterior.
          </p>
          <button
            className="button"
            disabled={Boolean(data.draft)}
            onClick={() => onGenerate(false)}
          >
            Actualizar rutina con caminata
            <ArrowRight size={18} aria-hidden="true" />
          </button>
          {data.draft && (
            <p className="fine-print">
              Finalizá o descartá la sesión en curso antes de actualizar.
            </p>
          )}
        </section>
      )}
      <div className="plan-banner">
        <div>
          <p className="eyebrow">TU ESTRUCTURA ACTUAL</p>
          <h2 ref={planHeading} tabIndex={-1} aria-label={`Estructura actual: ${plan.split}`}>
            {plan.split}
          </h2>
          <p>
            {plan.days.filter((d) => d.kind === 'strength').length} sesiones de fuerza · revisión{' '}
            {formatDate(plan.reviewAt)}
          </p>
        </div>
        <span className="tag lime">{plan.deload ? 'DESCARGA' : 'PLAN ACTIVO'}</span>
      </div>
      <section className="plan-profile-snapshot" aria-labelledby="plan-profile-title">
        <h3 id="plan-profile-title">Perfil usado por este plan</h3>
        <dl>
          <div>
            <dt>Nivel</dt>
            <dd>{levelNames[plan.profileSnapshot.level]}</dd>
          </div>
          <div>
            <dt>Disponibilidad</dt>
            <dd>{plan.profileSnapshot.days} días / semana</dd>
          </div>
          <div>
            <dt>Tiempo por sesión</dt>
            <dd>{plan.profileSnapshot.minutes} min</dd>
          </div>
          <div>
            <dt>Prioridad muscular</dt>
            <dd>{prioritiesLabel(plan.profileSnapshot)}</dd>
          </div>
        </dl>
      </section>
      <div className="routine-layout">
        <div className="stack">
          {plan.days.map((day, index) => (
            <article
              className={`day-card ${day.kind === 'recovery' ? 'recovery' : ''} ${day.emphasis ? `emphasis-${day.emphasis}` : ''}`}
              key={day.id}
            >
              <div className="day-header">
                <span className="day-number">{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <p className="eyebrow">
                    {weekdays[day.weekday]} ·{' '}
                    {day.emphasis
                      ? emphasisNames[day.emphasis]
                      : day.kind === 'strength'
                        ? 'Fuerza'
                        : 'Recuperación'}
                  </p>
                  <h2>{day.name}</h2>
                  <p className="muted">
                    <Clock3 size={14} /> {day.estimatedMinutes} min estimados{' '}
                    {day.kind === 'strength' && ` · ${day.exercises.length} ejercicios`}
                  </p>
                </div>
                {day.kind === 'recovery' ? (
                  <Leaf className="lime-text" />
                ) : (
                  <button
                    className="icon-button"
                    aria-label={`Ver ${day.name}`}
                    aria-expanded={open === day.id}
                    onClick={() => setOpen(open === day.id ? null : day.id)}
                  >
                    <ChevronDown />
                  </button>
                )}
              </div>
              {day.note && <p className="muted day-note">{day.note}</p>}
              {day.focus && day.focus.length > 0 && (
                <div className="day-focus-list" aria-label="Grupos protagonistas del día">
                  {day.focus.map((focus) => (
                    <div className="day-focus" key={focus.name}>
                      <div>
                        <strong>{focus.name}</strong>
                        <span>
                          {focus.exerciseIds.length} de {focus.targetExercises} ejercicios
                        </span>
                      </div>
                      <progress
                        max={focus.targetExercises}
                        value={Math.min(focus.exerciseIds.length, focus.targetExercises)}
                        aria-label={`${focus.name}: ${focus.exerciseIds.length} de ${focus.targetExercises} ejercicios`}
                      />
                      {focus.note && <p className="fine-print">{focus.note}</p>}
                    </div>
                  ))}
                  <p className="fine-print">
                    Variedad del grupo protagonista. Las series y el aporte indirecto se detallan en
                    el desglose semanal.
                  </p>
                </div>
              )}
              {open === day.id && day.kind === 'strength' && (
                <div className="prescription-list">
                  {day.exercises.map((p) => {
                    const e = getExercise(p.exerciseId);
                    return (
                      <div key={e.id} className="prescription-with-visual">
                        <ExerciseThumbnail exercise={e} />
                        <div className="prescription-name">
                          <strong>{e.name}</strong>
                          <small>{e.primary.map((m) => MUSCLE_LABELS[m]).join(' · ')}</small>
                        </div>
                        <span>
                          {p.sets} × {p.repsMin}–{p.repsMax}
                          {e.unit === 'seconds' ? ' s' : ''}
                          <small>
                            RIR {p.rir} · {p.restSeconds}s descanso
                          </small>
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
              {day.kind === 'strength' && (
                <button
                  className="button secondary full-width"
                  disabled={profileChanged}
                  title={
                    profileChanged
                      ? 'Actualizá la rutina para aplicar tu perfil antes de empezar.'
                      : undefined
                  }
                  onClick={() => onStart(day)}
                >
                  Empezar sesión <ArrowRight size={18} />
                </button>
              )}
              {day.walk && (
                <WalkCard
                  key={`${plan.id}-${day.id}-${today}`}
                  walk={day.walk}
                  planId={plan.id}
                  dayId={day.id}
                  date={today}
                  cardio={data.cardio}
                  onComplete={onWalk}
                  onRemove={onRemoveWalk}
                  disabled={
                    profileChanged ||
                    (data.draft?.planId === plan.id &&
                      data.draft?.dayId === day.id &&
                      data.draft?.status === 'paused')
                  }
                  disabledReason={
                    profileChanged
                      ? 'Actualizá la rutina para aplicar tu perfil antes de seguir esta caminata programada.'
                      : undefined
                  }
                  saving={walkSaving}
                  saveError={walkSaveError}
                  onRetry={onRetryWalkSave}
                />
              )}
              <StretchingCard
                selection={dayStretches(day, data.profile ?? plan.profileSnapshot)}
                mode="planned"
              />
            </article>
          ))}
        </div>
        <aside className="stack">
          <section className="card">
            <p className="eyebrow">DISTRIBUCIÓN SEMANAL</p>
            <h2>Un estímulo equilibrado</h2>
            <BodyMap volume={calculatePlanVolume(plan)} />
            <p className="fine-print">
              Series equivalentes estimadas. Principal ×1, secundario ×0,5. La recuperación
              individual importa más que el color del mapa.
            </p>
            <div className="weekly-volume-table">
              <table>
                <caption>Series planificadas por músculo y semana</caption>
                <thead>
                  <tr>
                    <th scope="col">Músculo</th>
                    <th scope="col">Directas</th>
                    <th scope="col">
                      Indirectas
                      <br />
                      ×0,5
                    </th>
                    <th scope="col">
                      Total
                      <br />
                      estimado
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {MUSCLES.map((muscle) => (
                    <tr key={muscle} data-muscle={muscle}>
                      <th scope="row">{MUSCLE_LABELS[muscle]}</th>
                      <td>{volumeNumber.format(volumeBreakdown[muscle].direct)}</td>
                      <td>{volumeNumber.format(volumeBreakdown[muscle].indirect)}</td>
                      <td>{volumeNumber.format(volumeBreakdown[muscle].total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="fine-print">
              La columna indirecta ya está ponderada: cada serie secundaria suma 0,5. El total suma
              directas e indirectas; es una estimación de planificación, no una medida fisiológica
              de estímulo o recuperación.
            </p>
          </section>
          <section className="card stack">
            <h2>El porqué de tu plan</h2>
            {plan.rationale.map((r, i) => (
              <p className="muted" key={i}>
                {r}
              </p>
            ))}
            {plan.warnings.map((w, i) => (
              <p className="notice" key={i}>
                {w}
              </p>
            ))}
            <p className="muted">{cardioAdvice(plan.profileSnapshot)}</p>
          </section>
        </aside>
      </div>
      <section className="card stack" aria-labelledby="training-methods-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">VARIEDAD CON CRITERIO</p>
            <h2 id="training-methods-title">Distintas formas de hacer las series</h2>
          </div>
          <span className="tag">Optativas</span>
        </div>
        <p className="muted">
          Tu plan empieza con series tradicionales. Si tenés experiencia y registros suficientes,
          podés revisar otro método en un ejercicio antes de ingresar sus datos.
        </p>
        <div className="method-catalog">
          {(['standard', 'ladder', 'bilbo'] as const).map((method) => (
            <article
              className={`method-catalog-card ${method === 'standard' ? 'default-method' : ''}`}
              key={method}
            >
              <p className="eyebrow">
                {method === 'standard' ? 'BASE DEL PLAN' : 'SELECCIÓN EXPLÍCITA'}
              </p>
              <h3>{METHOD_INFO[method].name}</h3>
              <p className="muted">{METHOD_INFO[method].summary}</p>
              <p className="method-formula">
                {method === 'standard'
                  ? 'Tu rango · tu descanso'
                  : method === 'ladder'
                    ? '3 → 4 → 5 → 6 → 7'
                    : '15–50 + series habituales'}
              </p>
              <p className="fine-print">
                {method === 'standard'
                  ? 'Disponible desde el inicio. El rango, las series y el descanso se adaptan a tu plan.'
                  : method === 'ladder'
                    ? 'Una vuelta FORJA: 15 segundos entre miniseries y 90 al terminar. Reserva cinco unidades conservadoras de volumen, sin equivalencia fisiológica exacta.'
                    : 'Variante inicial adaptada, no el ciclo oficial completo. La serie larga reemplaza la primera; las restantes conservan su rango habitual. Sin carga inicial calculada.'}
              </p>
            </article>
          ))}
        </div>
        <p className="notice">
          {plan.profileSnapshot.level === 'beginner'
            ? 'En esta etapa mantené las series tradicionales para construir técnica y referencias. Los métodos especiales requieren nivel intermedio o avanzado.'
            : 'Los métodos especiales requieren dos exposiciones completas y controladas del mismo ejercicio, buena recuperación y presupuesto de tiempo y volumen. La disponibilidad se confirma dentro de la sesión.'}
        </p>
        <p className="fine-print">
          Un solo ejercicio con método especial por sesión. Son opciones de organización, sin
          promesa de mejores resultados. Podés detener cualquier tramo antes de perder técnica; no
          es obligatorio completar ni llegar al fallo.
        </p>
      </section>
      <section className="card stack">
        <div className="section-heading">
          <h2>Revisar, ajustar, seguir</h2>
          <RefreshCw size={20} />
        </div>
        {review.map((r, i) => (
          <p className="muted" key={i}>
            {r}
          </p>
        ))}
        <p className="muted">
          Un ejercicio que funciona no necesita cambiar sólo porque pasó el tiempo. Crear una
          versión conserva tus planes y sesiones anteriores.
        </p>
        <div className="actions">
          <button className="button secondary" onClick={() => onGenerate(false)}>
            Revisar y generar rutina
          </button>
          <button className="button ghost" onClick={() => onGenerate(true)}>
            Proponer semana de descarga
          </button>
        </div>
      </section>
      {data.plans.length > 1 && (
        <section className="card">
          <h2>Versiones anteriores</h2>
          {data.plans
            .filter((p) => p.id !== plan.id)
            .slice()
            .reverse()
            .map((p) => (
              <details className="history-item" key={p.id}>
                <summary>
                  {p.name} · {formatDate(p.createdAt)}
                </summary>
                {p.days.map((d) => (
                  <div key={d.id}>
                    <h3>{d.name}</h3>
                    <p className="muted">
                      {d.exercises
                        .map(
                          (e) =>
                            `${getExercise(e.exerciseId).name} (${e.sets}×${e.repsMin}–${e.repsMax})`,
                        )
                        .join(', ') || 'Recuperación activa'}
                    </p>
                  </div>
                ))}
              </details>
            ))}
        </section>
      )}
    </div>
  );
}
