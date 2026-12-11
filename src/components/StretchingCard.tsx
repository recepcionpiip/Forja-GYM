import { useState } from 'react';
import { ChevronDown, Expand, Wind } from 'lucide-react';
import { stretchDuration, type Stretch, type StretchSelection } from '../domain/stretching';
import { MUSCLE_LABELS } from '../domain/types';
import { MovementDialog } from './ExerciseGuide';

function StretchImage({ stretch, detailed = false }: { stretch: Stretch; detailed?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="visual-unavailable">Ilustración no disponible</span>;
  return (
    <img
      className="stretch-illustration"
      src={`${import.meta.env.BASE_URL}stretch-art/${stretch.id}.webp`}
      alt={detailed ? `${stretch.name}: postura orientativa con la zona a estirar resaltada.` : ''}
      loading={detailed ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
    />
  );
}
function dose(stretch: Stretch) {
  return `20–30 s${stretch.positions === 2 ? ' por posición' : ''}${stretch.sides === 2 ? ' por lado' : ''} · 1 vuelta`;
}

export default function StretchingCard({
  selection,
  mode,
}: {
  selection: StretchSelection;
  mode: 'planned' | 'performed';
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = selection.items.find((s) => s.id === selectedId);
  const duration = stretchDuration(selection.items);
  const min = Math.ceil(duration.minSeconds / 60),
    max = Math.ceil(duration.maxSeconds / 60);
  return (
    <section className="stretching-card" aria-label="Estiramientos del día">
      <details>
        <summary className="stretching-summary">
          <Wind size={23} aria-hidden="true" />
          <span>
            <strong>Estiramientos del día</strong>
            <small>
              Opcional ·{' '}
              {selection.items.length
                ? `${min === max ? min : `${min}–${max}`} min adicionales`
                : 'Cierre suave'}
            </small>
          </span>
          <ChevronDown size={20} aria-hidden="true" />
        </summary>
        <div className="stack stretching-content">
          {selection.reason ? (
            <p className="notice">{selection.reason}</p>
          ) : (
            <>
              <p className="muted">
                {mode === 'planned'
                  ? 'Para después de los ejercicios programados.'
                  : 'Según los ejercicios con series completadas.'}{' '}
                Grupos principales:{' '}
                {selection.targets.map((m) => MUSCLE_LABELS[m]).join(' · ') ||
                  'sin ejercicios de fuerza'}
                .
              </p>
              {selection.items.length > 0 && (
                <>
                  <p>
                    Una vuelta suave, respirando con normalidad. Sin rebotes ni dolor. Si aparece
                    dolor articular, punzadas o mareo, detenete.
                  </p>
                  <p className="fine-print">
                    Este tiempo es adicional a la rutina y contempla ambos lados y cambios de
                    postura. Hacelo sólo si tenés tiempo; una segunda vuelta es opcional y suma
                    tiempo. No garantiza evitar agujetas ni acelerar la recuperación.
                  </p>
                  <div className="stretch-list">
                    {selection.items.map((stretch) => (
                      <button
                        type="button"
                        className="stretch-item"
                        key={stretch.id}
                        aria-label={`Ver estiramiento: ${stretch.name}`}
                        aria-haspopup="dialog"
                        onClick={(event) => {
                          event.currentTarget.focus();
                          setSelectedId(stretch.id);
                        }}
                      >
                        <StretchImage stretch={stretch} />
                        <span>
                          <strong>{stretch.name}</strong>
                          <small>{dose(stretch)}</small>
                          <small>{stretch.targets.map((m) => MUSCLE_LABELS[m]).join(' · ')}</small>
                        </span>
                        <Expand size={17} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </>
              )}
              {selection.uncovered.length > 0 && (
                <p className="notice">
                  Sin variante compatible para{' '}
                  {selection.uncovered.map((m) => MUSCLE_LABELS[m]).join(', ')} según tus
                  limitaciones. Consultá una alternativa adecuada; no fuerces una postura.
                </p>
              )}
            </>
          )}
        </div>
      </details>
      {selected && (
        <MovementDialog
          id={selected.id}
          title={selected.name}
          subtitle="Estiramiento suave · al terminar"
          onClose={() => setSelectedId(null)}
        >
          <div className="movement-guide stretch-guide" data-stretch-guide={selected.id}>
            <StretchImage key={selected.id} stretch={selected} detailed />
            <p className="guide-cue">{dose(selected)}</p>
            <p>{selected.targets.map((m) => MUSCLE_LABELS[m]).join(' · ')}</p>
            {selected.positions === 2 && (
              <p className="fine-print">
                Imagen izquierda: palma hacia arriba. Derecha: palma hacia abajo. Hacé ambas
                posiciones con cada brazo.
              </p>
            )}
            <p className="fine-print">
              Zona resaltada orientativa; no representa activación ni una medición del estiramiento.
            </p>
          </div>
          <h3>Cómo hacerlo</h3>
          <ol className="instruction-list">
            {selected.instructions.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className="notice">{selected.caution}</p>
          <p className="muted">
            Respirá de forma continua. Buscá sólo tensión suave, sin dolor ni rebotes. Soltá
            despacio y no fuerces el recorrido de la imagen.
          </p>
          <p className="fine-print">
            Ilustración original orientativa. Revisión profesional independiente pendiente.
          </p>
        </MovementDialog>
      )}
    </section>
  );
}
