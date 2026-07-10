import { SectionLabel } from "../SectionLabel";
import { ShanyrakGrid } from "../Orbit";

const rules = [
  "Конфиденциальность обязательна",
  "Опоздания и пропуски без причины недопустимы",
  "Уважение к границам и формату",
  "Формат не предполагает денежных отношений между участниками",
];

export function Expectations() {
  return (
    <section className="relative py-28 md:py-40 border-t border-line/50 overflow-hidden">
      <ShanyrakGrid
        size={520}
        opacity={0.07}
        className="pointer-events-none absolute -left-32 top-1/2 -translate-y-1/2 hidden md:block"
      />

      <div className="relative mx-auto max-w-[1240px] px-6 md:px-12 grid md:grid-cols-12 gap-y-16 md:gap-x-16">
        <div className="md:col-span-5">
          <SectionLabel index="06" name="Ожидания" />
          <h2 className="mt-10 font-serif text-[44px] md:text-[72px] leading-[1] tracking-[-0.01em]">
            Правила, которые <span className="italic text-brass">держат уровень.</span>
          </h2>
        </div>

        <ul className="md:col-span-7 md:pt-4">
          {rules.map((r, i) => (
            <li
              key={r}
              className="grid grid-cols-[56px_1fr] gap-8 py-7 border-t border-line first:border-t-0 last:border-b last:border-line"
            >
              <span className="font-mono text-caption tracking-caption text-brass pt-2">
                — {`0${i + 1}`}
              </span>
              <span className="font-serif text-[22px] md:text-[26px] leading-snug text-paper">
                {r}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
