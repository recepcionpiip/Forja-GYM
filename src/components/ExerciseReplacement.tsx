import { ArrowRight, X } from 'lucide-react';
import { EQUIPMENT_LABELS, type Exercise } from '../domain/types';

export default function ExerciseReplacement({
  id,
  name,
  options,
  disabled,
  onSelect,
  onClose,
}: {
  id: string;
  name: string;
  options: Exercise[];
  disabled: boolean;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <section
      id={id}
      className="exercise-replacement stack"
      aria-label={`Alternativas para ${name}`}
    >
      <div className="section-heading">
        <h3>Elegí un reemplazo</h3>
        <button className="icon-button" aria-label="Cancelar cambio de ejercicio" onClick={onClose}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <p className="fine-print">
        Para esta sesión. Mismo trabajo muscular, equipo y limitaciones de tu perfil; sin repetir
        ejercicios del día. Revisá la técnica y elegí tu carga.
      </p>
      {options.length === 0 ? (
        <p className="notice">
          No hay otro ejercicio compatible disponible en la biblioteca que no esté ya en este día.
          Revisá el equipamiento de tu perfil si cambió. No se modificó tu ejercicio.
        </p>
      ) : (
        options.map((option) => (
          <button
            key={option.id}
            className="button secondary replacement-option"
            disabled={disabled}
            aria-label={`Usar ${option.name}`}
            onClick={() => onSelect(option.id)}
          >
            <span>
              <strong>{option.name}</strong>
              <small>
                {option.equipment.map((equipment) => EQUIPMENT_LABELS[equipment]).join(' · ')}
              </small>
            </span>
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        ))
      )}
    </section>
  );
}
