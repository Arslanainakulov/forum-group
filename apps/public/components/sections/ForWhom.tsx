import { SectionLabel } from "../SectionLabel";

const items = [
  {
    title: "Предприниматели и руководители",
    body: "Те, кто принимает решения и несёт за них ответственность.",
  },
  {
    title: "Те, кто устал держать всё в себе",
    body: "Когда не с кем поговорить на равных — без оценки и фасадов.",
  },
  {
    title: "Те, кому нужна не мотивация",
    body: "А честный разбор, трезвый взгляд и среда равных по уровню.",
  },
];

export function ForWhom() {
  return (
    <section
      id="format"
      className="py-28 md:py-40 border-t border-line/50"
    >
      <div className="mx-auto max-w-[1240px] px-6 md:px-12 grid md:grid-cols-12 gap-y-16 md:gap-x-16">
        <div className="md:col-span-5">
          <SectionLabel index="01" name="Для кого" />
          <h2 className="mt-10 font-serif text-[44px] md:text-[80px] leading-[0.95] tracking-[-0.01em]">
            Не для всех.
            <br />
            <span className="italic text-brass">И в этом смысл.</span>
          </h2>
        </div>

        <ol className="md:col-span-7 md:pt-4">
          {items.map((it, i) => (
            <li
              key={it.title}
              className="grid grid-cols-[56px_1fr] gap-8 py-8 md:py-10 border-t border-line first:border-t-0"
            >
              <div className="font-serif italic text-[28px] text-brass leading-none pt-2">
                {`0${i + 1}`}
              </div>
              <div>
                <div className="font-serif text-[26px] md:text-[32px] leading-tight text-paper">
                  {it.title}
                </div>
                <p className="mt-3 font-sans text-[16px] leading-[1.65] text-sand max-w-[52ch]">
                  {it.body}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
