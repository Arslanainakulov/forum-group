// The real "Орбита" brand mark — a ring of 8 dots, one in brass (the circle of equals, one
// spot always open). Same geometry as apps/public/components/LogoMark.tsx and Orbit.tsx —
// duplicated locally (pure SVG, no deps) rather than reworking the public site's imports for
// a members-app redesign; kept 1:1 with the brand book so it never visually drifts.

export function LogoMark({ size = 36 }: { size?: number }) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 3;
  const dotR = Math.max(1.4, size / 28);
  const dots = Array.from({ length: 8 }, (_, i) => {
    const angle = (i / 8) * Math.PI * 2 - Math.PI / 2;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
      brass: i === 2,
    };
  });
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#B58A4F" strokeWidth="1" opacity="0.6" />
      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={dotR} fill={d.brass ? "#B58A4F" : "#EFE8D6"} />
      ))}
    </svg>
  );
}

type OrbitProps = {
  size?: number;
  className?: string;
  withMark?: boolean;
  rings?: number;
  opacity?: number;
};

/** Quiet ambient background pattern — always fainter than the content it sits behind (8-14%). */
export function Orbit({ size = 520, className = "", withMark = true, rings = 1, opacity = 0.14 }: OrbitProps) {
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
            <circle cx={cx} cy={cy} r={r} fill="none" stroke="#B58A4F" strokeWidth={idx === 0 ? 0.6 : 0.4} />
            {points.map((p, i) => (
              <circle key={i} cx={p.x} cy={p.y} r={dotR} fill={p.brass ? "#B58A4F" : "#EFE8D6"} />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
