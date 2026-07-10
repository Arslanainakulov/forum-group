import { SectionLabel } from "../SectionLabel";
import { Diagram2D, Diagram3D } from "../VisionDiagram";

const willNot = [
  "Не обучение",
  "Не терапия",
  "Не нетворкинг",
  "Не мнения и советы",
  "Не бизнес-клуб",
];

const willBe = [
  "Зрелые предприниматели 30+ лет с твёрдыми результатами",
  "Круг тотальной правды о себе и бизнесе",
  "Поддерживающее поле, помогающее справиться с задачами",
  "Инструменты мастермайнда, трекерства и групповой динамики",
  "Достигнутая цель — или больше, чем цель",
];

export function Vision() {
  return (
    <section id="vision" className="py-28 md:py-40 border-t border-line/50">
      <div className="mx-auto max-w-[1240px] px-6 md:px-12">
        {/* Заголовок и суть */}
        <div className="grid md:grid-cols-12 gap-y-12 md:gap-x-16">
          <div className="md:col-span-5">
            <SectionLabel index="01" name="Взгляд 3D" />
            <h2 className="mt-10 font-serif text-[40px] md:text-[68px] leading-[1] tracking-[-0.01em]">
              Закрытый <span className="italic text-brass">совет директоров</span> твоего
              бизнеса и жизни.
            </h2>
          </div>

          <div className="md:col-span-7 md:pt-4 space-y-6">
            <p className="font-sans text-[18px] md:text-[20px] leading-[1.6] text-paper/90">
              8–10 сильных предпринимателей ставят твой запрос в центр круга. Каждый видит то,
              чего не видишь ты, — <span className="text-brass">взгляд 3D</span>.
            </p>
            <p className="font-sans text-[16px] leading-[1.7] text-sand max-w-[56ch]">
              Ограничения, возможности, слепые зоны, самообман, точки роста. Из фрагментов
              складывается более полная картина реальности — и план действий.
            </p>
          </div>
        </div>

        {/* Диаграмма 2D vs 3D */}
        <div className="mt-24 grid md:grid-cols-2 gap-y-16 md:gap-x-0 border-t border-line">
          <VisionPanel
            eyebrow="2D видение"
            eyebrowMute
            subtitle="Когда бизнес в центре"
            diagram={<Diagram2D />}
            caption="Каждый смотрит со своей стороны. Фрагменты. Ограниченный угол обзора."
            footer="Реальность в 2D"
          />
          <div className="md:border-l border-line md:pl-12">
            <VisionPanel
              eyebrow="3D видение"
              subtitle="Когда мы смотрим вместе"
              diagram={<Diagram3D />}
              caption="Мы складываем взгляды, опыт и контекст. Появляется объём, глубина и настоящая картина."
              footer="Реальность в 3D"
              accent
            />
          </div>
        </div>

        {/* Нижняя ремарка */}
        <div className="mt-16 rounded-2xl border border-line px-8 py-7 flex items-start gap-5">
          <span className="text-brass font-serif text-[28px] leading-none pt-1">✳</span>
          <p className="font-serif italic text-[20px] md:text-[24px] leading-snug text-paper/85 max-w-3xl">
            Форум-группа — это когда бизнес в центре, а люди вокруг создают объёмное понимание
            и лучшие решения.
          </p>
        </div>

        {/* Что не будет / что будет */}
        <div className="mt-24 grid md:grid-cols-2 gap-y-12 md:gap-x-16 border-t border-line pt-16">
          <div>
            <p className="font-mono text-caption tracking-caption uppercase text-mute">
              ❌ Чего не будет
            </p>
            <ul className="mt-8 space-y-4">
              {willNot.map((r) => (
                <li
                  key={r}
                  className="flex items-baseline gap-4 border-b border-line/60 pb-4 font-serif text-[22px] md:text-[26px] text-paper/70"
                >
                  <span className="text-mute font-mono text-caption">✕</span>
                  {r}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="font-mono text-caption tracking-caption uppercase text-brass">
              ✅ Что будет
            </p>
            <ul className="mt-8 space-y-4">
              {willBe.map((r) => (
                <li
                  key={r}
                  className="flex items-baseline gap-4 border-b border-line/60 pb-4 font-serif text-[20px] md:text-[24px] text-paper"
                >
                  <span className="text-brass font-mono text-caption pt-1">→</span>
                  {r}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

function VisionPanel({
  eyebrow,
  subtitle,
  diagram,
  caption,
  footer,
  accent,
  eyebrowMute,
}: {
  eyebrow: string;
  subtitle: string;
  diagram: React.ReactNode;
  caption: string;
  footer: string;
  accent?: boolean;
  eyebrowMute?: boolean;
}) {
  return (
    <div className="pt-14 md:pt-16 md:pr-12 text-center">
      <h3
        className={`font-serif text-[28px] md:text-[34px] leading-none ${
          accent ? "text-brass" : "text-paper"
        }`}
      >
        {eyebrow}
      </h3>
      <p className="mt-3 font-mono text-caption tracking-caption uppercase text-mute">
        {subtitle}
      </p>

      <div className="mt-10 mx-auto max-w-[360px]">{diagram}</div>

      <p className="mt-10 font-sans text-[16px] leading-[1.6] text-sand max-w-[42ch] mx-auto">
        {caption}
      </p>

      <div className="mt-8 flex items-center justify-center gap-4">
        <span className="h-px w-8 bg-line" />
        <span
          className={`font-mono text-caption tracking-caption uppercase ${
            accent ? "text-brass" : "text-mute"
          }`}
        >
          {footer}
        </span>
        <span className="h-px w-8 bg-line" />
      </div>
    </div>
  );
}
