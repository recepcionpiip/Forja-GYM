import { useState } from 'react';
import { ArrowRight, CalendarDays, Clock3, Leaf, RefreshCw, ChevronDown } from 'lucide-react';
import { calculatePlanVolume, getProgramReview, cardioAdvice } from '../domain/engine';
import { getExercise } from '../domain/exercises';
import { METHOD_INFO } from '../domain/methods';
import { MUSCLE_LABELS, type AppData, type PlanDay } from '../domain/types';
import { formatDate } from '../domain/metrics';
import BodyMap from './BodyMap';
const weekdays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
export default function Routines({
  data,
  onStart,
  onGenerate,
}: {
  data: AppData;
  onStart: (day: PlanDay) => void;
  onGenerate: (deload: boolean) => void;
}) {
  const plan = data.plans.find((p) => p.id === data.activePlanId);
  const [open, setOpen] = useState<string | null>(null);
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
      <div className="plan-banner">
        <div>
          <p className="eyebrow">TU ESTRUCTURA ACTUAL</p>
          <h2>{plan.split}</h2>
          <p>
            {plan.days.filter((d) => d.kind === 'strength').length} sesiones de fuerza · revisión{' '}
            {formatDate(plan.reviewAt)}
          </p>
        </div>
        <span className="tag lime">{plan.deload ? 'DESCARGA' : 'PLAN ACTIVO'}</span>
      </div>
      <div className="routine-layout">
        <div className="stack">
          {plan.days.map((day, index) => (
            <article
              className={`day-card ${day.kind === 'recovery' ? 'recovery' : ''}`}
              key={day.id}
            >
              <div className="day-header">
                <span className="day-number">{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <p className="eyebrow">
                    {weekdays[day.weekday]} · {day.kind === 'strength' ? 'FUERZA' : 'RECUPERACIÓN'}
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
                    onClick={() => setOpen(open === day.id ? null : day.id)}
                  >
                    <ChevronDown />
                  </button>
                )}
              </div>
              {day.note && <p className="muted day-note">{day.note}</p>}
              {(open === day.id || index === 0) && day.kind === 'strength' && (
                <div className="prescription-list">
                  {day.exercises.map((p) => {
                    const e = getExercise(p.exerciseId);
                    return (
                      <div key={e.id}>
                        <div>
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
                <button className="button secondary full-width" onClick={() => onStart(day)}>
                  Empezar sesión <ArrowRight size={18} />
                </button>
              )}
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
            <p className="muted">{cardioAdvice(data.profile!)}</p>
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
            Revisar y generar versión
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
