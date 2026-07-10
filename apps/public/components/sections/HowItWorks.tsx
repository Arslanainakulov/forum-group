import { SectionLabel } from "../SectionLabel";

const steps = [
  {
    roman: "I",
    title: "Регулярные встречи раз в неделю",
    body: "Встречаемся в фиксированное время — без переносов и опозданий.",
  },
  {
    roman: "II",
    title: "Каждый отчитывается по действиям за неделю",
    body: "Каждый по таймингу. Что действительно важно для достижения целей.",
  },
  {
    roman: "III",
    title: "Группа даёт честный разбор",
    body: "Обратная связь от равных — без советов из позиции сверху.",
  },
];

export function HowItWorks() {
  return (
    <section className="relative py-28 md:py-40 bg-anthracite/60 border-t border-line/50">
      <div className="mx-auto max-w-[1240px] px-6 md:px-12 grid md:grid-cols-12 gap-y-16 md:gap-x-16">
        <div className="md:col-span-5">
          <SectionLabel index="05" name="Как устроено" />
          <h2 className="mt-10 font-serif text-[44px] md:text-[80px] leading-[0.95] tracking-[-0.01em]">
            Простая <span className="italic text-brass">дисциплина</span>
            <br />
            встречи.
          </h2>
          <p className="mt-10 font-sans text-[17px] leading-[1.65] text-sand max-w-md">
            Без масок и драмы. Только цель, действия, запрос, разбор и
            ответственность.
          </p>
          <div className="mt-12 flex flex-col gap-3 font-mono text-caption tracking-caption uppercase text-paper">
            <span className="inline-flex items-center gap-3">
              <span className="size-1 rounded-full bg-brass" />
              12 недель · Четверг 17:00–21:00
            </span>
            <span className="inline-flex items-center gap-3 text-mute">
              <span className="size-1 rounded-full bg-brass" />
              Ценность ×3–10 · Мест меньше, чем желающих
            </span>
          </div>
        </div>

        <ol className="md:col-span-7 relative">
          {/* Латунная вертикальная линия — таймлайн */}
          <span
            aria-hidden
            className="absolute left-[27px] top-2 bottom-2 w-px bg-gradient-to-b from-brass/60 via-brass/20 to-transparent"
          />
          {steps.map((s, i) => (
            <li
              key={s.roman}
              className="relative grid grid-cols-[56px_1fr] gap-8 py-8 first:pt-0 last:pb-0"
            >
              <div className="relative z-10">
                <div className="size-14 rounded-full bg-anthracite border border-brass/60 flex items-center justify-center font-serif italic text-[24px] text-brass">
                  {s.roman}
                </div>
              </div>
              <div className="pt-3">
                <div className="font-serif text-[24px] md:text-[30px] leading-tight text-paper">
                  {s.title}
                </div>
                <p className="mt-3 font-sans text-[16px] leading-[1.65] text-sand max-w-[52ch]">
                  {s.body}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
