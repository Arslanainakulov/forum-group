// Диаграмма «2D vs 3D видение» — графический язык бренда «Орбита».
// Слева: бизнес в центре, каждый смотрит со своей стороны (плоско).
// Справа: круг складывает взгляды — объём, глубина, картина в 3D.

const CX = 180;
const CY = 180;

type Pt = { x: number; y: number };

function ring(radius: number, count = 8): Pt[] {
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    return { x: CX + radius * Math.cos(a), y: CY + radius * Math.sin(a) };
  });
}

function Person({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cx={0} cy={-7} r={6} fill={color} />
      <path d="M-11 12 a11 11 0 0 1 22 0 z" fill={color} />
    </g>
  );
}

// Луч от участника к центру (усечён у иконки и у сферы бизнеса).
function spoke(p: Pt, coreR: number) {
  const dx = CX - p.x;
  const dy = CY - p.y;
  const d = Math.hypot(dx, dy);
  const ux = dx / d;
  const uy = dy / d;
  return {
    x1: p.x + ux * 18,
    y1: p.y + uy * 18,
    x2: CX - ux * (coreR + 8),
    y2: CY - uy * (coreR + 8),
  };
}

const PAPER = "#EDE3CA";
const BRASS = "#B58A4F";
const MUTE = "#A39A82";

export function Diagram2D() {
  const pts = ring(140);
  return (
    <svg viewBox="0 0 360 360" className="w-full h-auto" aria-hidden>
      <defs>
        <marker id="ah2" markerWidth="7" markerHeight="7" refX="5.5" refY="3" orient="auto">
          <path d="M0 0 L6 3 L0 6 z" fill={MUTE} />
        </marker>
      </defs>

      {pts.map((p, i) => {
        const s = spoke(p, 52);
        return (
          <line
            key={i}
            x1={s.x1}
            y1={s.y1}
            x2={s.x2}
            y2={s.y2}
            stroke={MUTE}
            strokeWidth="1"
            strokeDasharray="3 4"
            markerEnd="url(#ah2)"
            opacity="0.55"
          />
        );
      })}

      <circle cx={CX} cy={CY} r={52} fill="#242019" stroke="#2D281F" strokeWidth="1" />
      <text
        x={CX}
        y={CY + 4}
        textAnchor="middle"
        fontFamily="var(--font-mono), monospace"
        fontSize="12"
        letterSpacing="2"
        fill={MUTE}
      >
        БИЗНЕС
      </text>

      {pts.map((p, i) => (
        <Person key={i} x={p.x} y={p.y} color={PAPER} />
      ))}
    </svg>
  );
}

export function Diagram3D() {
  const pts = ring(150);
  return (
    <svg viewBox="0 0 360 360" className="w-full h-auto" aria-hidden>
      <defs>
        <radialGradient id="core3d" cx="42%" cy="38%" r="70%">
          <stop offset="0%" stopColor="#E3B872" />
          <stop offset="55%" stopColor={BRASS} />
          <stop offset="100%" stopColor="#7C5C30" />
        </radialGradient>
      </defs>

      {/* Сфера-орбита: внешнее кольцо + долготы + широты */}
      <circle cx={CX} cy={CY} r={150} fill="none" stroke={BRASS} strokeWidth="0.8" opacity="0.5" />
      <ellipse cx={CX} cy={CY} rx={150} ry={54} fill="none" stroke={BRASS} strokeWidth="0.7" opacity="0.4" />
      <ellipse cx={CX} cy={CY} rx={54} ry={150} fill="none" stroke={BRASS} strokeWidth="0.7" opacity="0.4" />
      <ellipse
        cx={CX}
        cy={CY}
        rx={150}
        ry={90}
        fill="none"
        stroke={BRASS}
        strokeWidth="0.6"
        opacity="0.3"
        transform={`rotate(45 ${CX} ${CY})`}
      />
      <ellipse
        cx={CX}
        cy={CY}
        rx={150}
        ry={90}
        fill="none"
        stroke={BRASS}
        strokeWidth="0.6"
        opacity="0.3"
        transform={`rotate(-45 ${CX} ${CY})`}
      />

      {/* Сетка взглядов: каждый связан с каждым (объём) */}
      {pts.map((a, i) =>
        pts.slice(i + 1).map((b, j) => (
          <line
            key={`${i}-${j}`}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke={BRASS}
            strokeWidth="0.4"
            opacity="0.16"
          />
        ))
      )}

      {/* Лучи к бизнесу */}
      {pts.map((p, i) => {
        const s = spoke(p, 44);
        return (
          <line
            key={`s${i}`}
            x1={s.x1}
            y1={s.y1}
            x2={s.x2}
            y2={s.y2}
            stroke={BRASS}
            strokeWidth="0.8"
            strokeDasharray="2 5"
            opacity="0.5"
          />
        );
      })}

      <circle cx={CX} cy={CY} r={44} fill="url(#core3d)" />
      <text
        x={CX}
        y={CY + 4}
        textAnchor="middle"
        fontFamily="var(--font-mono), monospace"
        fontSize="12"
        letterSpacing="2"
        fill="#14110D"
        fontWeight="600"
      >
        БИЗНЕС
      </text>

      {pts.map((p, i) => (
        <Person key={i} x={p.x} y={p.y} color={PAPER} />
      ))}
    </svg>
  );
}
