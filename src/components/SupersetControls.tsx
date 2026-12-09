import { useState } from 'react';
import type { Profile, Session } from '../domain/types';
import {
  applySuperset,
  hasResults,
  nextSupersetSet,
  oppositePair,
  removeSuperset,
  supersetAvailability,
  supersetIndices,
  supersetRest,
} from '../domain/supersets';

export default function SupersetControls({
  session,
  profile,
  history,
  reserved,
  onChange,
}: {
  session: Session;
  profile: Profile;
  history: Session[];
  reserved: number;
  onChange: (session: Session) => void;
}) {
  const [error, setError] = useState('');
  const indices = supersetIndices(session);
  const next = nextSupersetSet(session);
  const pairs = session.exercises.flatMap((e, a) =>
    session.exercises.flatMap((other, b) =>
      b > a && oppositePair(e.exerciseId, other.exerciseId) ? [[a, b]] : [],
    ),
  );
  function apply(a: number, b: number) {
    try {
      onChange(applySuperset(session, a, b, profile, history, Date.now(), reserved));
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <section className="card stack" aria-label="Superseries">
      <p className="eyebrow">ORGANIZACIÓN OPCIONAL</p>
      <h2>Superseries</h2>
      {error && (
        <p role="alert" className="notice danger">
          {error}
        </p>
      )}
      {indices.length === 2 ? (
        <>
          <p>
            <strong>A:</strong> {session.exercises[indices[0]].exerciseName}
            <br />
            <strong>B:</strong> {session.exercises[indices[1]].exerciseName}
          </p>
          <p className="muted">
            A → transición 15 s → B → descanso {supersetRest(session, indices[1])} s. Repetí por
            ronda. Podés extender descansos o guardar una sesión parcial; no fuerces el orden ante
            molestias.
          </p>
          <p role="status">
            {next
              ? `Siguiente: ${next.exerciseIndex === indices[0] ? 'A' : 'B'} · ${session.exercises[next.exerciseIndex].exerciseName} · serie ${next.setIndex + 1}`
              : 'Superserie completada'}
          </p>
          {next && (
            <button
              className="button"
              disabled={session.status !== 'active'}
              onClick={() => {
                document
                  .getElementById(`exercise-${next.exerciseIndex}`)
                  ?.scrollIntoView({ block: 'start', behavior: 'smooth' });
                document
                  .getElementById(`exercise-${next.exerciseIndex}`)
                  ?.focus({ preventScroll: true });
              }}
            >
              Ir al siguiente ejercicio
            </button>
          )}
          <button
            className="button secondary"
            disabled={
              session.status !== 'active' || indices.some((i) => hasResults(session.exercises[i]))
            }
            onClick={() => {
              try {
                onChange(removeSuperset(session));
                setError('');
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            Desarmar superserie
          </button>
          <p className="fine-print">
            Podés desarmarla antes de ingresar datos en A o B. Conserva tus series originales. El
            presupuesto reserva descansos completos por precaución.
          </p>
        </>
      ) : (
        <details>
          <summary>Elegir pareja de ejercicios</summary>
          <div className="stack">
            <p className="muted">
              Una pareja de empuje/remo o bíceps/tríceps ya presentes, sin agregar series. Requiere
              experiencia, equipo compatible, dos registros previos y buena recuperación.
            </p>
            {!pairs.length && (
              <p>
                No hay parejas compatibles en esta sesión. Conservá sus ejercicios; podés probar en
                un día de torso o cuerpo completo.
              </p>
            )}
            {pairs.map(([a, b]) => {
              const check = supersetAvailability(
                session,
                a,
                b,
                profile,
                history,
                Date.now(),
                reserved,
              );
              return (
                <div className="stack" key={`${a}-${b}`}>
                  <strong>
                    {session.exercises[a].exerciseName} + {session.exercises[b].exerciseName}
                  </strong>
                  <p className="fine-print">{check.reason}</p>
                  <button
                    className="button secondary"
                    disabled={!check.allowed}
                    onClick={() => apply(a, b)}
                  >
                    Usar esta superserie
                  </button>
                </div>
              );
            })}
          </div>
        </details>
      )}
    </section>
  );
}
