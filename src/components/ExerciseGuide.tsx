import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Expand, ShieldCheck, X } from 'lucide-react';
import { MUSCLES, MUSCLE_LABELS, type Exercise, type Muscle } from '../domain/types';
import { exerciseGuides } from '../visuals/exercise-guides';
import BodyMap from './BodyMap';
import ExerciseIllustration from './ExerciseIllustration';

export function ExerciseGuideContent({ exercise }: { exercise: Exercise }) {
  const guide = exerciseGuides[exercise.id];
  return (
    <>
      <div className="movement-guide" data-exercise-guide={exercise.id}>
        <ExerciseIllustration key={exercise.id} exercise={exercise} detailed />
        <div className="guide-positions">
          {guide?.captions.map((caption, i) => (
            <span key={caption}>
              {i + 1}. {caption}
            </span>
          ))}
        </div>
        {guide?.note && <p className="guide-cue">{guide.note}</p>}
        <p className="visual-legend">
          <span>
            <i className="primary-key" />
            Principal
          </span>
          <span>
            <i className="secondary-key" />
            Secundario (mapa)
          </span>
        </p>
        <p className="fine-print">
          Ilustración orientativa. Las zonas coloreadas son aproximadas; ajustá el recorrido y el
          equipo a tu cuerpo.
        </p>
      </div>
      <div className="detail-muscles">
        <BodyMap
          compact
          highlight={{ primary: exercise.primary, secondary: exercise.secondary }}
          volume={
            Object.fromEntries(
              MUSCLES.map((m) => [
                m,
                exercise.primary.includes(m) ? 1 : exercise.secondary.includes(m) ? 0.5 : 0,
              ]),
            ) as Record<Muscle, number>
          }
        />
        <div>
          <h3>Trabajo principal</h3>
          <p>{exercise.primary.map((m) => MUSCLE_LABELS[m]).join(', ')}</p>
          <h3>Trabajo secundario</h3>
          <p className="muted">
            {exercise.secondary.map((m) => MUSCLE_LABELS[m]).join(', ') ||
              'Sin contribución indirecta asignada'}
          </p>
        </div>
      </div>
      <h3>Cómo realizarlo</h3>
      <ol className="instruction-list">
        {exercise.instructions.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <h3>Errores frecuentes</h3>
      <ul className="instruction-list">
        {exercise.mistakes.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ul>
      <div className="notice">
        <ShieldCheck size={20} />
        <p>{exercise.safety}</p>
      </div>
      <p className="fine-print">
        Ilustración generada para FORJA GYM · revisión profesional independiente pendiente.
      </p>
    </>
  );
}

function GuideDialog({ exercise, onClose }: { exercise: Exercise; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog?.showModal();
    return () => {
      dialog?.close();
      document.body.style.overflow = overflow;
      if (previous?.isConnected) previous.focus();
    };
  }, []);
  return createPortal(
    <dialog
      ref={ref}
      className="modal card exercise-guide-dialog"
      aria-label={`Guía de ${exercise.name}`}
      onCancel={onClose}
      onClose={onClose}
      onKeyDown={(event) => {
        if (event.key === 'Tab') {
          event.preventDefault();
          ref.current?.querySelector<HTMLButtonElement>('button')?.focus();
        }
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
    >
      <div className="guide-dialog-inner" onClick={(event) => event.stopPropagation()}>
        <button
          type="button"
          className="icon-button modal-close"
          aria-label="Cerrar guía"
          onClick={onClose}
        >
          <X />
        </button>
        <p className="eyebrow">GUÍA DE MOVIMIENTO</p>
        <h2>{exercise.name}</h2>
        <p className="muted">{exercise.englishName}</p>
        <ExerciseGuideContent exercise={exercise} />
      </div>
    </dialog>,
    document.body,
  );
}

export default function ExerciseThumbnail({ exercise }: { exercise: Exercise }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };
  return (
    <>
      <button
        type="button"
        ref={trigger}
        className="exercise-thumbnail"
        aria-label={`Ver guía de ${exercise.name}`}
        aria-haspopup="dialog"
        onClick={(event) => {
          event.currentTarget.focus();
          setOpen(true);
        }}
      >
        <ExerciseIllustration exercise={exercise} />
        <span className="thumbnail-expand" aria-hidden="true">
          <Expand size={12} />
        </span>
      </button>
      {open && <GuideDialog exercise={exercise} onClose={close} />}
    </>
  );
}
