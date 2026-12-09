import { useEffect, useRef, useState } from 'react';
import { Search, ArrowUpRight, X, Dumbbell, ShieldCheck } from 'lucide-react';
import { exercises } from '../domain/exercises';
import {
  EQUIPMENT,
  EQUIPMENT_LABELS,
  MUSCLES,
  MUSCLE_LABELS,
  type Muscle,
  type Equipment,
  type Exercise,
} from '../domain/types';
import BodyMap from './BodyMap';
const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
export default function Library() {
  const [query, setQuery] = useState(''),
    [muscle, setMuscle] = useState<Muscle | ''>(''),
    [equipment, setEquipment] = useState<Equipment | ''>(''),
    [selected, setSelected] = useState<Exercise | null>(null);

  const dialogRef = useRef<HTMLElement>(null),
    triggerRef = useRef<HTMLButtonElement | null>(null);
  const modalOpen = selected !== null;
  useEffect(() => {
    if (!modalOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setSelected(null);
        return;
      }
      if (event.key !== 'Tab') return;
      const panel = dialogRef.current;
      const controls = panel?.querySelectorAll<HTMLElement>(
        'button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])',
      );
      const visible = controls
        ? [...controls].filter((element) => element.getClientRects().length > 0)
        : [];
      if (!visible.length) {
        event.preventDefault();
        panel?.focus();
        return;
      }
      const first = visible[0],
        last = visible[visible.length - 1];
      if (
        event.shiftKey &&
        (document.activeElement === first || !panel?.contains(document.activeElement))
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last || !panel?.contains(document.activeElement))
      ) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (triggerRef.current?.isConnected) triggerRef.current.focus();
    };
  }, [modalOpen]);
  useEffect(() => {
    if (selected) {
      dialogRef.current?.scrollTo(0, 0);
      dialogRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
    }
  }, [selected?.id]);
  const filtered = exercises.filter(
    (e) =>
      (!query || normalize(`${e.name} ${e.englishName}`).includes(normalize(query))) &&
      (!muscle || e.primary.includes(muscle) || e.secondary.includes(muscle)) &&
      (!equipment || e.equipment.includes(equipment)),
  );
  return (
    <div className="stack">
      <div className="page-title">
        <div>
          <p className="eyebrow">MOVETE CON CONOCIMIENTO</p>
          <h1>
            La técnica primero<span>.</span>
          </h1>
          <p className="muted">{exercises.length} ejercicios. Una base para entrenar mejor.</p>
        </div>
        <Dumbbell className="title-icon" />
      </div>
      <div className="library-tools">
        <label className="search-field">
          <Search size={20} />
          <input
            type="search"
            placeholder="Buscar ejercicio en español o inglés"
            aria-label="Buscar ejercicios"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label className="field">
          Músculo
          <select value={muscle} onChange={(e) => setMuscle(e.target.value as Muscle | '')}>
            <option value="">Todos los músculos</option>
            {MUSCLES.map((m) => (
              <option key={m} value={m}>
                {MUSCLE_LABELS[m]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Equipo
          <select
            value={equipment}
            onChange={(e) => setEquipment(e.target.value as Equipment | '')}
          >
            <option value="">Todo el equipamiento</option>
            {EQUIPMENT.map((v) => (
              <option key={v} value={v}>
                {EQUIPMENT_LABELS[v]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="fine-print">
        Contenido original con revisión de coherencia de datos. La revisión independiente por un
        profesional del ejercicio está pendiente.
      </p>
      <div className="exercise-grid">
        {filtered.map((e, i) => (
          <button
            className="exercise-card"
            key={e.id}
            onClick={(event) => {
              triggerRef.current = event.currentTarget;
              setSelected(e);
            }}
          >
            <div className="exercise-art">
              <span>{String(i + 1).padStart(2, '0')}</span>
              <Dumbbell size={46} strokeWidth={1} />
              <span className="exercise-pattern">
                {e.primary.map((m) => MUSCLE_LABELS[m]).join(' / ')}
              </span>
            </div>
            <div className="exercise-card-copy">
              <p className="eyebrow">
                {e.difficulty === 'beginner'
                  ? 'BASE'
                  : e.difficulty === 'intermediate'
                    ? 'INTERMEDIO'
                    : 'AVANZADO'}
              </p>
              <h2>{e.name}</h2>
              <p>{e.equipment.map((v) => EQUIPMENT_LABELS[v]).join(' · ')}</p>
              <ArrowUpRight size={20} />
            </div>
          </button>
        ))}
      </div>
      {filtered.length === 0 && (
        <div className="empty-state">
          <Search />
          <h2>No encontramos ese ejercicio</h2>
          <p>Probá otro nombre o quitá un filtro.</p>
          <button
            className="button secondary"
            onClick={() => {
              setQuery('');
              setMuscle('');
              setEquipment('');
            }}
          >
            Limpiar filtros
          </button>
        </div>
      )}
      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <section
            ref={dialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={selected.name}
            className="modal card"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="icon-button modal-close"
              aria-label="Cerrar ejercicio"
              onClick={() => setSelected(null)}
            >
              <X />
            </button>
            <p className="eyebrow">GUÍA DE MOVIMIENTO</p>
            <h2>{selected.name}</h2>
            <p className="muted">{selected.englishName}</p>
            <div className="detail-muscles">
              <BodyMap
                compact
                volume={
                  Object.fromEntries(
                    MUSCLES.map((m) => [
                      m,
                      selected.primary.includes(m) ? 1 : selected.secondary.includes(m) ? 0.5 : 0,
                    ]),
                  ) as Record<Muscle, number>
                }
              />
              <div>
                <h3>Trabajo principal</h3>
                <p>{selected.primary.map((m) => MUSCLE_LABELS[m]).join(', ')}</p>
                <h3>Trabajo secundario</h3>
                <p className="muted">
                  {selected.secondary.map((m) => MUSCLE_LABELS[m]).join(', ') ||
                    'Sin contribución indirecta asignada'}
                </p>
              </div>
            </div>
            <h3>Cómo realizarlo</h3>
            <ol className="instruction-list">
              {selected.instructions.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
            <h3>Errores frecuentes</h3>
            <ul className="instruction-list">
              {selected.mistakes.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
            <div className="notice">
              <ShieldCheck size={20} />
              <p>{selected.safety}</p>
            </div>
            <h3>Alternativas del catálogo</h3>
            <p className="muted">Revisá compatibilidad con tu equipo y limitaciones.</p>
            <div className="chip-group">
              {selected.alternatives.map((id) => {
                const e = exercises.find((x) => x.id === id);
                return (
                  e && (
                    <button className="chip" key={id} onClick={() => setSelected(e)}>
                      {e.name}
                    </button>
                  )
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
