export default function IdleSessionNotice({
  onContinue,
  onFinish,
  disabled = false,
}: {
  onContinue: () => void;
  onFinish: () => void;
  disabled?: boolean;
}) {
  return (
    <section className="card stack idle-notice" aria-label="Sesión pausada por inactividad">
      <div role="status">
        <h2>¿Seguís entrenando?</h2>
        <p className="muted">
          Pausamos la rutina después de 15 minutos sin registrar actividad. El tiempo posterior no
          se suma y tus series se conservan.
        </p>
      </div>
      <div className="timing-actions">
        <button className="button" disabled={disabled} onClick={onContinue}>
          Seguir entrenando
        </button>
        <button className="button secondary" disabled={disabled} onClick={onFinish}>
          Revisar y terminar
        </button>
      </div>
    </section>
  );
}
