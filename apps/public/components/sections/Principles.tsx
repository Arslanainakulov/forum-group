import { SectionLabel } from "../SectionLabel";
import { LogoMark } from "../LogoMark";

const items = [
  {
    title: "Конфиденциальность",
    body: "Всё, сказанное в группе, остаётся в группе.",
  },
  {
    title: "Честность",
    body: "Без вежливой лжи и удобных формулировок.",
  },
  {
    title: "Дисциплина",
    body: "Регламент, время и формат соблюдаются всеми.",
  },
  {
    title: "Регулярность",
    body: "Системные встречи, а не редкие порывы.",
  },
];

export function Principles() {
  return (
    <section className="py-28 md:py-40 border-t border-line/50">
      <div className="mx-auto max-w-[1240px] px-6 md:px-12">
        <div className="max-w-3xl">
          <SectionLabel index="04" name="Принципы" />
          <h2 className="mt-10 font-serif text-[44px] md:text-[80px] leading-[0.95] tracking-[-0.01em]">
            Четыре опоры <span className="italic text-brass">формата.</span>
          </h2>
        </div>

        <div className="mt-20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-line">
          {items.map((it, i) => (
            <div
              key={it.title}
              className={`py-12 md:py-14 md:px-8 first:md:pl-0 last:md:pr-0 min-h-[280px] flex flex-col ${
                i > 0 ? "lg:border-l border-line" : ""
              } ${i > 0 ? "sm:[&:nth-child(2)]:border-l" : ""} sm:[&:nth-child(3)]:border-t lg:[&:nth-child(3)]:border-t-0`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-caption tracking-caption text-brass">
                  {`0${i + 1}`}
                </span>
                <LogoMark size={24} />
              </div>
              <h3 className="mt-10 font-serif text-[30px] md:text-[32px] text-paper leading-tight">
                {it.title}
              </h3>
              <p className="mt-4 font-sans text-[16px] leading-[1.65] text-sand mt-auto pt-6">
                {it.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
