export default function TrendChart({
  points,
  label,
  unit,
}: {
  points: { label: string; value: number }[];
  label: string;
  unit: string;
}) {
  if (points.length === 0)
    return (
      <div className="chart-empty">
        <span className="empty-line" />
        <p>Todavía no hay registros en este período.</p>
        <small>Cada sesión es un nuevo punto de partida.</small>
      </div>
    );
  const low = Math.min(...points.map((p) => p.value)),
    high = Math.max(...points.map((p) => p.value));
  const span = Math.max(high - low, 1),
    min = low - span * 0.2,
    max = high + span * 0.2;
  const coords = points.map((p, i) => ({
    x: 40 + (points.length === 1 ? 0.5 : i / (points.length - 1)) * 480,
    y: 145 - ((p.value - min) / (max - min)) * 120,
    ...p,
  }));
  const line = coords.map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join(' ');
  return (
    <div className="trend">
      <svg
        viewBox="0 0 560 180"
        role="img"
        aria-label={`${label}: ${points.map((p) => `${p.label}, ${p.value} ${unit}`).join('; ')}`}
      >
        <defs>
          <linearGradient id={`gradient-${unit.replace(/\W/g, '')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#80b2ff" stopOpacity=".22" />
            <stop offset="100%" stopColor="#80b2ff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[35, 85, 145].map((y) => (
          <line key={y} x1="40" y1={y} x2="520" y2={y} stroke="#343d49" strokeDasharray="3 6" />
        ))}
        {coords.length > 1 && (
          <path
            d={`${line} L520,155 L40,155 Z`}
            fill={`url(#gradient-${unit.replace(/\W/g, '')})`}
          />
        )}
        <path d={line} fill="none" stroke="#80b2ff" strokeWidth="3" strokeLinejoin="round" />
        {coords.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="4" fill="#80b2ff">
            <title>
              {p.label}: {p.value} {unit}
            </title>
          </circle>
        ))}
        <text x="40" y="175" fill="#a8b2c1" fontSize="12">
          {points[0].label}
        </text>
        <text x="520" y="175" textAnchor="end" fill="#a8b2c1" fontSize="12">
          {points.length > 1 ? points.at(-1)!.label : ''}
        </text>
      </svg>
      <details>
        <summary>Ver valores</summary>
        <div className="chart-values">
          {points.map((p, i) => (
            <span key={i}>
              {p.label}{' '}
              <strong>
                {p.value.toLocaleString('es-AR')} {unit}
              </strong>
            </span>
          ))}
        </div>
      </details>
    </div>
  );
}
