// Знак — кольцо из 8 точек, одна латунная (символ круга равных, одно место освобождается).
// Источник идеи: брендбук «Орбита», раздел 06.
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
