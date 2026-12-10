import { MUSCLES, MUSCLE_LABELS, type Volume, type Muscle } from '../domain/types';
const regions: { muscle: Muscle; d: string }[] = [
  {
    muscle: 'pecho',
    d: 'M39 54 Q50 49 59 57 L59 76 Q48 79 39 68 Z M63 57 Q72 49 83 54 L83 68 Q74 79 63 76 Z',
  },
  {
    muscle: 'hombros',
    d: 'M34 52 Q23 53 21 70 L34 72 39 56 Z M87 52 Q99 53 101 70 L88 72 83 56 Z',
  },
  { muscle: 'biceps', d: 'M23 75 34 77 30 98 19 98 Z M89 77 100 75 104 98 93 98 Z' },
  { muscle: 'antebrazos', d: 'M19 101 30 103 23 130 14 130 Z M93 103 104 101 109 130 100 130 Z' },
  { muscle: 'abdominales', d: 'M44 81 58 81 58 117 48 120 Z M64 81 78 81 74 120 64 117 Z' },
  {
    muscle: 'cuadriceps',
    d: 'M39 133 57 131 57 167 50 184 39 178 Z M65 131 83 133 83 178 72 184 65 167 Z',
  },
  {
    muscle: 'gemelos',
    d: 'M40 190 52 191 48 223 39 223 Z M70 191 82 190 83 223 74 223 Z M184 190 196 191 192 223 183 223 Z M214 191 226 190 227 223 218 223 Z',
  },
  { muscle: 'trapecios', d: 'M194 45 205 54 216 45 220 60 205 73 190 60 Z' },
  { muscle: 'espalda-alta', d: 'M185 62 201 76 201 88 184 81 Z M209 76 225 62 226 81 209 88 Z' },
  { muscle: 'dorsales', d: 'M184 85 201 92 201 116 190 107 Z M209 92 226 85 220 107 209 116 Z' },
  { muscle: 'lumbar', d: 'M194 112 202 119 208 119 216 112 219 129 191 129 Z' },
  { muscle: 'triceps', d: 'M167 75 178 77 174 100 163 99 Z M233 77 244 75 248 99 237 100 Z' },
  {
    muscle: 'gluteos',
    d: 'M184 133 Q192 127 202 134 L202 151 183 155 Z M208 134 Q218 127 226 133 L227 155 208 151 Z',
  },
  {
    muscle: 'femorales',
    d: 'M183 158 201 155 196 184 184 180 Z M209 155 227 158 226 180 214 184 Z',
  },
];
const silhouette =
  'M53 43 C35 45 20 47 17 70 L10 128 Q8 141 16 142 L22 138 34 90 36 121 32 153 34 186 32 230 30 239 48 239 54 191 61 159 68 191 74 239 92 239 90 230 88 186 90 153 86 121 88 90 100 138 106 142 Q114 141 112 128 L105 70 Q102 47 69 43 L69 37 Q81 29 75 16 Q72 6 61 6 Q50 6 47 16 Q41 29 53 37 Z';
export default function BodyMap({
  volume,
  compact = false,
  highlight,
}: {
  volume: Volume;
  compact?: boolean;
  highlight?: { primary: Muscle[]; secondary: Muscle[] };
}) {
  const max = Math.max(1, ...Object.values(volume));
  return (
    <div className={`body-map ${compact ? 'compact' : ''}`}>
      <svg
        viewBox="0 0 268 255"
        role="img"
        aria-label={
          highlight
            ? 'Músculos principales y secundarios, vista anterior y posterior'
            : 'Mapa orientativo de estímulo muscular, vista anterior y posterior'
        }
      >
        <path d={silhouette} fill="#20262f" stroke="#343d49" />
        <path d={silhouette} transform="translate(144 0)" fill="#20262f" stroke="#343d49" />
        {regions.map((r, i) => (
          <path
            key={i}
            d={r.d}
            fill={
              highlight
                ? highlight.primary.includes(r.muscle)
                  ? '#c6f65b'
                  : highlight.secondary.includes(r.muscle)
                    ? '#75b7e8'
                    : '#303741'
                : volume[r.muscle] > 0
                  ? '#80b2ff'
                  : '#303741'
            }
            fillOpacity={
              highlight ? 1 : volume[r.muscle] > 0 ? 0.25 + (0.75 * volume[r.muscle]) / max : 1
            }
          >
            <title>
              {MUSCLE_LABELS[r.muscle]}:{' '}
              {highlight
                ? highlight.primary.includes(r.muscle)
                  ? 'principal'
                  : highlight.secondary.includes(r.muscle)
                    ? 'secundario'
                    : 'sin contribución asignada'
                : `${volume[r.muscle]} series estimadas`}
            </title>
          </path>
        ))}
      </svg>
      {!compact && (
        <div className="muscle-bars">
          {MUSCLES.map((m) => (
            <div className="muscle-row" key={m}>
              <span>{MUSCLE_LABELS[m]}</span>
              <div className="bar-track">
                <i style={{ width: `${(volume[m] / max) * 100}%` }} />
              </div>
              <b>{volume[m].toLocaleString('es-AR')}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
