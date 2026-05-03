// Графический язык бренда: орбита, восемь точек, шаңырақ-сетка.
// Источник: брендбук «Орбита», раздел 11.
// Правило: паттерн всегда тише объекта на котором лежит. Opacity 8–14%.

type OrbitProps = {
  size?: number;
  className?: string;
  withMark?: boolean;       // отметить одну точку латунью
  rings?: number;           // количество концентрических колец
  opacity?: number;
};

export function Orbit({
  size = 520,
  className = "",
  withMark = true,
  rings = 1,
  opacity = 0.14,
}: OrbitProps) {
  const cx = size / 2;
  const cy = size / 2;
  const baseR = size / 2 - 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className={className}
      style={{ opacity }}
      aria-hidden
    >
      {Array.from({ length: rings }, (_, idx) => {
        const r = baseR - idx * (baseR / (rings + 1));
        const dotR = Math.max(2, size / 220);
        const points = Array.from({ length: 8 }, (_, i) => {
          const angle = (i / 8) * Math.PI * 2 - Math.PI / 2;
          return {
            x: cx + r * Math.cos(angle),
            y: cy + r * Math.sin(angle),
            brass: idx === 0 && withMark && i === 2,
          };
        });
        return (
          <g key={idx}>
            <circle
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke="#B58A4F"
              strokeWidth={idx === 0 ? 0.6 : 0.4}
            />
            {points.map((p, i) => (
              <circle
                key={i}
                cx={p.x}
                cy={p.y}
                r={dotR}
                fill={p.brass ? "#B58A4F" : "#EFE8D6"}
              />
            ))}
          </g>
        );
      })}
    </svg>
  );
}

// Тонкая «шаңырақ-сетка» — 6 диаметров через центр + кольцо.
export function ShanyrakGrid({
  size = 320,
  className = "",
  opacity = 0.1,
}: {
  size?: number;
  className?: string;
  opacity?: number;
}) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 2;
  const lines = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI;
    return {
      x1: cx + r * Math.cos(a),
      y1: cy + r * Math.sin(a),
      x2: cx - r * Math.cos(a),
      y2: cy - r * Math.sin(a),
    };
  });
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className={className}
      style={{ opacity }}
      aria-hidden
    >
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#B58A4F" strokeWidth="0.5" />
      <circle cx={cx} cy={cy} r={r * 0.66} fill="none" stroke="#B58A4F" strokeWidth="0.4" />
      <circle cx={cx} cy={cy} r={r * 0.33} fill="none" stroke="#B58A4F" strokeWidth="0.4" />
      {lines.map((l, i) => (
        <line key={i} {...l} stroke="#B58A4F" strokeWidth="0.3" />
      ))}
    </svg>
  );
}
