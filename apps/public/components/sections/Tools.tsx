import { SectionLabel } from "../SectionLabel";
import { Orbit } from "../Orbit";

const tools = [
  {
    n: "01",
    tag: "Дисциплина",
    title: "Трекерство",
    body:
      "Регулярность, обязательства, цели, отчёт, движение. Не на словах — в действии каждую неделю.",
  },
  {
    n: "02",
    tag: "Мышление",
    title: "Мастермайнд",
    body:
      "Коллективный ум сильных предпринимателей — несколько углов зрения на одну задачу.",
  },
  {
    n: "03",
    tag: "Глубина",
    title: "Групповая динамика",
    body:
      "Честность, отражение, доверие, напряжение — то, что превращает встречу в настоящий разбор.",
  },
];

export function Tools() {
  return (
    <section className="relative py-28 md:py-40 bg-anthracite/60 overflow-hidden">
      <Orbit
        size={680}
        rings={2}
        opacity={0.08}
        className="pointer-events-none absolute -right-40 top-10 hidden md:block"
      />

      <div className="relative mx-auto max-w-[1240px] px-6 md:px-12">
        <div className="grid md:grid-cols-12 gap-12">
          <div className="md:col-span-7">
            <SectionLabel index="03" name="Инструменты" />
            <h2 className="mt-10 font-serif leading-[0.95] tracking-[-0.01em]">
              <span className="block text-[44px] md:text-[80px]">
                Ядро — <span className="italic text-brass">форум-группа.</span>
              </span>
              <span className="mt-4 block text-[24px] md:text-[38px] text-sand">
                Плюс <span className="italic">три инструмента.</span>
              </span>
            </h2>
          </div>
          <p className="md:col-span-5 font-sans text-[17px] leading-[1.65] text-sand self-end">
            В основе — методология форум-групп. Вокруг неё работают трекерство,
            мастермайнд и групповая динамика: каждый инструмент проверен на
            собственном опыте, а максимальная эффективность рождается в их синергии.
          </p>
        </div>

        <div className="mt-20 grid md:grid-cols-3 border-t border-line">
          {tools.map((t, i) => (
            <div
              key={t.n}
              className={`py-12 md:py-14 md:px-10 first:md:pl-0 last:md:pr-0 ${
                i > 0 ? "md:border-l border-line" : ""
              }`}
            >
              <div className="flex items-baseline justify-between">
                <span className="font-serif text-[48px] text-paper leading-none">
                  {t.n}
                </span>
                <span className="font-mono text-caption tracking-caption uppercase text-brass">
                  — {t.tag}
                </span>
              </div>
              <h3 className="mt-10 font-serif text-[30px] md:text-[34px] text-paper">
                {t.title}
              </h3>
              <p className="mt-5 font-sans text-[16px] leading-[1.65] text-sand max-w-[42ch]">
                {t.body}
              </p>
            </div>
          ))}
        </div>

        <p className="mt-16 text-center font-serif italic text-[22px] md:text-[26px] leading-snug text-paper/80 max-w-2xl mx-auto">
          «Каждый инструмент без двух других — лишь часть. Вместе — синергичный
          результативный формат».
        </p>
      </div>
    </section>
  );
}
