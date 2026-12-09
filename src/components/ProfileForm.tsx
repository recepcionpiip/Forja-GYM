import { useState, type FormEvent } from 'react';
import { ArrowRight, ShieldCheck, UserRound } from 'lucide-react';
import {
  EQUIPMENT,
  EQUIPMENT_LABELS,
  GOALS,
  GOAL_LABELS,
  MUSCLES,
  MUSCLE_LABELS,
  type Equipment,
  type Goal,
  type Level,
  type Limitation,
  type Muscle,
  type Profile,
} from '../domain/types';

interface Props {
  initial: Profile | null;
  onSave: (profile: Profile) => void;
  onCancel?: () => void;
}
const LIMITATIONS: { id: Limitation; label: string }[] = [
  { id: 'knee', label: 'Rodillas' },
  { id: 'back', label: 'Espalda' },
  { id: 'shoulder', label: 'Hombros' },
  { id: 'wrist', label: 'Muñecas' },
  { id: 'hip', label: 'Caderas' },
];
const LOWER_BODY_PRIORITY: Muscle[] = ['cuadriceps', 'femorales', 'gluteos', 'gemelos'];
const toggle = <T,>(values: T[], item: T): T[] =>
  values.includes(item) ? values.filter((value) => value !== item) : [...values, item];

export default function ProfileForm({ initial, onSave, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? '');
  const [age, setAge] = useState(initial?.age.toString() ?? '');
  const [sex, setSex] = useState(initial?.sex ?? '');
  const [height, setHeight] = useState(initial?.height.toString() ?? '');
  const [initialWeight, setInitialWeight] = useState(initial?.initialWeight.toString() ?? '');
  const [currentWeight, setCurrentWeight] = useState(initial?.currentWeight.toString() ?? '');
  const [targetWeight, setTargetWeight] = useState(initial?.targetWeight?.toString() ?? '');
  const [level, setLevel] = useState<Level>(initial?.level ?? 'beginner');
  const [days, setDays] = useState(initial?.days ?? 3);
  const [minutes, setMinutes] = useState(initial?.minutes ?? 45);
  const [goal, setGoal] = useState<Goal>(initial?.goal ?? 'muscle');
  const [secondaryGoal, setSecondaryGoal] = useState<Goal | ''>(initial?.secondaryGoal ?? '');
  const [equipment, setEquipment] = useState<Equipment[]>(initial?.equipment ?? ['bodyweight']);
  const [limitations, setLimitations] = useState<Limitation[]>(initial?.limitations ?? []);
  const [limitationNotes, setLimitationNotes] = useState(initial?.limitationNotes ?? '');
  const [professionalClearance, setProfessionalClearance] = useState(
    initial?.professionalClearance ?? false,
  );
  const [priorities, setPriorities] = useState<Muscle[]>(initial?.priorities ?? []);
  const [preferredSplit, setPreferredSplit] = useState<Profile['preferredSplit']>(
    initial?.preferredSplit ?? 'auto',
  );
  const [error, setError] = useState('');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const validNumber = (value: string, min: number, max: number) =>
      value.trim() !== '' &&
      Number.isFinite(Number(value)) &&
      Number(value) >= min &&
      Number(value) <= max;
    if (!name.trim() || name.trim().length > 60)
      return setError('Ingresá un nombre de hasta 60 caracteres.');
    if (!validNumber(age, 18, 110) || !Number.isInteger(Number(age)))
      return setError('Las rutinas automatizadas están disponibles para adultos de 18 a 110 años.');
    if (!validNumber(height, 100, 250))
      return setError('Revisá tu altura: ingresala en centímetros, entre 100 y 250.');
    if (
      !validNumber(initialWeight, 25, 400) ||
      !validNumber(currentWeight, 25, 400) ||
      (targetWeight !== '' && !validNumber(targetWeight, 25, 400))
    )
      return setError('Revisá los pesos: usá kilogramos, entre 25 y 400.');
    if (secondaryGoal === goal)
      return setError('Elegí un objetivo secundario diferente del principal, o dejalo vacío.');
    onSave({
      id: initial?.id ?? crypto.randomUUID(),
      name: name.trim(),
      age: Number(age),
      sex: sex || undefined,
      height: Number(height),
      initialWeight: Number(initialWeight),
      currentWeight: Number(currentWeight),
      targetWeight: targetWeight === '' ? undefined : Number(targetWeight),
      level,
      days,
      minutes,
      goal,
      secondaryGoal: secondaryGoal || undefined,
      equipment: equipment.includes('bodyweight') ? equipment : ['bodyweight', ...equipment],
      limitations,
      limitationNotes: limitationNotes.trim(),
      professionalClearance,
      priorities,
      preferredSplit,
      updatedAt: new Date().toISOString(),
    });
  }

  return (
    <form onSubmit={submit} className="stack profile-form">
      <div className="section-heading">
        <div>
          <p className="eyebrow">TU PUNTO DE PARTIDA</p>
          <h1>{initial ? 'Tu perfil, a tu ritmo.' : 'Todo empieza con vos.'}</h1>
          <p className="muted">Un plan que se adapta a tu experiencia, tu tiempo y tu equipo.</p>
        </div>
        <UserRound size={32} aria-hidden="true" />
      </div>
      <section className="card stack" aria-labelledby="personal-title">
        <div>
          <p className="eyebrow">01 / SOBRE VOS</p>
          <h2 id="personal-title">Conocé tu punto de partida</h2>
        </div>
        <label className="field">
          Nombre
          <input
            name="name"
            autoComplete="given-name"
            maxLength={60}
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="¿Cómo te llamás?"
          />
        </label>
        <div className="field-grid">
          <label className="field">
            Edad
            <input
              name="age"
              type="number"
              inputMode="numeric"
              min={18}
              max={110}
              step={1}
              required
              value={age}
              onChange={(event) => setAge(event.target.value)}
              placeholder="Años"
            />
          </label>
          <label className="field">
            Altura (cm)
            <input
              name="height"
              type="number"
              inputMode="decimal"
              min={100}
              max={250}
              step="0.1"
              required
              value={height}
              onChange={(event) => setHeight(event.target.value)}
              placeholder="Centímetros"
            />
          </label>
          <label className="field">
            Peso inicial (kg)
            <input
              name="initialWeight"
              type="number"
              inputMode="decimal"
              min={25}
              max={400}
              step="0.1"
              required
              value={initialWeight}
              onChange={(event) => setInitialWeight(event.target.value)}
              placeholder="Kilogramos"
            />
          </label>
          <label className="field">
            Peso actual (kg)
            <input
              name="currentWeight"
              type="number"
              inputMode="decimal"
              min={25}
              max={400}
              step="0.1"
              required
              value={currentWeight}
              onChange={(event) => setCurrentWeight(event.target.value)}
              placeholder="Kilogramos"
            />
          </label>
          <label className="field">
            Peso objetivo (kg) <span className="muted">Opcional</span>
            <input
              name="targetWeight"
              type="number"
              inputMode="decimal"
              min={25}
              max={400}
              step="0.1"
              value={targetWeight}
              onChange={(event) => setTargetWeight(event.target.value)}
              placeholder="Sin objetivo de peso"
            />
          </label>
          <label className="field">
            Sexo <span className="muted">Opcional</span>
            <select value={sex} onChange={(event) => setSex(event.target.value)}>
              <option value="">Prefiero no indicarlo</option>
              <option value="female">Femenino</option>
              <option value="male">Masculino</option>
              <option value="other">Otra opción</option>
            </select>
          </label>
        </div>
        <p className="muted">
          El sexo y el peso corporal no determinan tus cargas. La planificación automatizada está
          disponible para mayores de 18 años.
        </p>
      </section>

      <section className="card stack" aria-labelledby="training-title">
        <div>
          <p className="eyebrow">02 / TU ENTRENAMIENTO</p>
          <h2 id="training-title">Hacelo sostenible</h2>
        </div>
        <label className="field">
          Experiencia en gimnasio
          <select value={level} onChange={(event) => setLevel(event.target.value as Level)}>
            <option value="beginner">Principiante · estoy aprendiendo</option>
            <option value="intermediate">Intermedio · entreno con regularidad</option>
            <option value="advanced">Avanzado · técnica consolidada</option>
          </select>
        </label>
        <div className="field-grid">
          <label className="field">
            Días disponibles por semana
            <select value={days} onChange={(event) => setDays(Number(event.target.value))}>
              {Array.from({ length: 7 }, (_, index) => index + 1).map((day) => (
                <option value={day} key={day}>
                  {day} {day === 1 ? 'día' : 'días'}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Minutos por entrenamiento
            <select value={minutes} onChange={(event) => setMinutes(Number(event.target.value))}>
              {[...new Set([15, 20, 30, 45, 60, 75, 90, 105, 120, minutes])]
                .sort((a, b) => a - b)
                .map((duration) => (
                  <option value={duration} key={duration}>
                    {duration} minutos
                  </option>
                ))}
            </select>
          </label>
          <label className="field">
            Objetivo principal
            <select
              value={goal}
              onChange={(event) => {
                setGoal(event.target.value as Goal);
                if (secondaryGoal === event.target.value) setSecondaryGoal('');
              }}
            >
              {GOALS.map((item) => (
                <option key={item} value={item}>
                  {GOAL_LABELS[item]}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Objetivo secundario <span className="muted">Opcional</span>
            <select
              value={secondaryGoal}
              onChange={(event) => setSecondaryGoal(event.target.value as Goal | '')}
            >
              <option value="">Sin objetivo secundario</option>
              {GOALS.filter((item) => item !== goal).map((item) => (
                <option key={item} value={item}>
                  {GOAL_LABELS[item]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="field">
          Distribución preferida
          <select
            value={preferredSplit}
            onChange={(event) => setPreferredSplit(event.target.value as Profile['preferredSplit'])}
          >
            <option value="auto">Recomendada según mi perfil</option>
            <option value="full-body">Full Body · cuerpo completo</option>
            <option value="upper-lower">Torso / Piernas</option>
            <option value="ppl">Push / Pull / Legs</option>
            <option value="hybrid">PPL + Torso / Piernas</option>
            <option value="body-part">Dividida por grupos musculares</option>
          </select>
        </label>
        <p className="muted">
          La distribución se ajusta si no es compatible con tu experiencia o disponibilidad. Los
          días extra pueden incluir recuperación activa.
        </p>
        <fieldset>
          <legend>Equipamiento disponible</legend>
          <div className="chip-group">
            {EQUIPMENT.map((item) => (
              <label key={item} className={`chip ${equipment.includes(item) ? 'active' : ''}`}>
                <input
                  type="checkbox"
                  checked={equipment.includes(item)}
                  disabled={item === 'bodyweight'}
                  onChange={() => setEquipment(toggle(equipment, item))}
                />
                {EQUIPMENT_LABELS[item]}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>
            Músculos que querés priorizar <span className="muted">Opcional</span>
          </legend>
          <div className="priority-presets" role="group" aria-label="Prioridades rápidas">
            <button
              type="button"
              className={`chip ${priorities.length === 0 ? 'active' : ''}`}
              aria-pressed={priorities.length === 0}
              onClick={() => setPriorities([])}
            >
              Todo el cuerpo
            </button>
            <button
              type="button"
              className={`chip ${priorities.length === LOWER_BODY_PRIORITY.length && LOWER_BODY_PRIORITY.every((item) => priorities.includes(item)) ? 'active' : ''}`}
              aria-pressed={
                priorities.length === LOWER_BODY_PRIORITY.length &&
                LOWER_BODY_PRIORITY.every((item) => priorities.includes(item))
              }
              onClick={() => setPriorities([...LOWER_BODY_PRIORITY])}
            >
              Piernas y glúteos
            </button>
          </div>
          <p className="fine-print">
            Estas opciones reemplazan la selección de músculos. Podés ajustarla debajo y usar el
            botón de guardar para aplicar la preferencia a tu perfil.
          </p>
          <div className="chip-group">
            {MUSCLES.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={priorities.includes(item)}
                className={`chip ${priorities.includes(item) ? 'active' : ''}`}
                onClick={() => setPriorities(toggle(priorities, item))}
              >
                {MUSCLE_LABELS[item]}
              </button>
            ))}
          </div>
          <p className="muted">
            Priorizar no implica excluir los demás grupos ni superar los límites de volumen.
          </p>
        </fieldset>
      </section>

      <section className="card stack" aria-labelledby="health-title">
        <div>
          <p className="eyebrow">03 / ENTRENÁ CON CUIDADO</p>
          <h2 id="health-title">Tus límites también importan</h2>
        </div>
        <fieldset>
          <legend>
            Zonas con limitaciones <span className="muted">Si corresponde</span>
          </legend>
          <div className="chip-group">
            {LIMITATIONS.map((item) => (
              <label
                key={item.id}
                className={`chip ${limitations.includes(item.id) ? 'active' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={limitations.includes(item.id)}
                  onChange={() => {
                    setLimitations(toggle(limitations, item.id));
                    setProfessionalClearance(false);
                  }}
                />
                {item.label}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="field">
          Lesiones, limitaciones o indicaciones relevantes
          <textarea
            maxLength={1000}
            rows={3}
            value={limitationNotes}
            onChange={(event) => {
              setLimitationNotes(event.target.value);
              setProfessionalClearance(false);
            }}
            placeholder="Opcional. Esta información queda en tu dispositivo."
          />
        </label>
        {(limitations.length > 0 || limitationNotes.trim()) && (
          <div className="notice stack">
            <p>
              La app aplica exclusiones generales; no interpreta diagnósticos ni prescribe
              rehabilitación. Una limitación requiere orientación profesional antes de usar una
              rutina automatizada.
            </p>
            <label className="check-label">
              <input
                type="checkbox"
                checked={professionalClearance}
                onChange={(event) => setProfessionalClearance(event.target.checked)}
              />
              Cuento con orientación profesional para entrenar con estas limitaciones.
            </label>
          </div>
        )}
        <p className="muted">
          <ShieldCheck size={18} aria-hidden="true" /> Tus datos se guardan localmente. Si sentís
          dolor, mareos o malestar inusual, interrumpí la actividad y buscá orientación profesional.
        </p>
      </section>
      {error && (
        <p className="notice danger" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button type="submit" className="button">
          {initial ? 'Guardar cambios' : 'Guardar perfil'}
          <ArrowRight size={18} aria-hidden="true" />
        </button>
        {onCancel && (
          <button type="button" className="button ghost" onClick={onCancel}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
