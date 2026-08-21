import { SectionLabel } from "../SectionLabel";
import { CTAButton } from "../CTAButton";
import { Orbit } from "../Orbit";

export function Organizer() {
  return (
    <section
      id="apply"
      className="relative py-28 md:py-40 bg-anthracite/60 border-t border-line/50 overflow-hidden"
    >
      <Orbit
        size={760}
        rings={3}
        opacity={0.1}
        className="pointer-events-none absolute -right-60 -bottom-40 hidden md:block"
      />

      <div className="relative mx-auto max-w-[1240px] px-6 md:px-12 grid md:grid-cols-12 gap-y-16 md:gap-x-16">
        <div className="md:col-span-6">
          <SectionLabel index="08" name="Организатор" />
          <h2 className="mt-10 font-serif text-[44px] md:text-[80px] leading-[0.95] tracking-[-0.01em]">
            Арслан <br />
            <span className="italic text-brass">Айнакулов</span>
          </h2>
          <p className="mt-10 font-sans text-[17px] leading-[1.7] text-sand max-w-md">
            Организатор и ведущий формата. Опыт в трекерстве, наставничестве,
            мастермайндах, групповой динамике и гештальт-подходе. Собираю формат
            не из теории, а из пройденного опыта.
          </p>
          <p className="mt-6 font-mono text-caption tracking-caption uppercase text-mute">
            Астана · 2026 · Концепция «Орбита»
          </p>
        </div>

        <aside className="md:col-span-6 md:col-start-7">
          <div className="relative pt-10 pl-0 md:pl-12 border-t md:border-t-0 md:border-l border-brass/40">
            <p className="font-mono text-caption tracking-caption uppercase text-brass">
              — Отбор в 2 этапа
            </p>
            <h3 className="mt-8 font-serif text-[36px] md:text-[48px] leading-[1.05] text-paper">
              Связаться <span className="italic">лично.</span>
            </h3>
            <p className="mt-6 font-sans text-[17px] leading-[1.7] text-sand max-w-md">
              Первый этап отбора провожу лично я — 15 минут онлайн-созвон, чтобы
              понять: совпадаем ли мы по уровню, ценностям и готовности к честной
              работе. Второй этап — сами участники группы.
            </p>

            <div className="mt-10 flex flex-wrap gap-4">
              <CTAButton
                external
                href="https://wa.me/77019796928?text=%D0%97%D0%B4%D1%80%D0%B0%D0%B2%D1%81%D1%82%D0%B2%D1%83%D0%B9%D1%82%D0%B5%2C%20%D1%85%D0%BE%D1%87%D1%83%20%D1%83%D0%B7%D0%BD%D0%B0%D1%82%D1%8C%20%D0%BF%D1%80%D0%BE%20%D0%A1%D0%BE%D0%B2%D0%B5%D1%82%20%D0%94%D0%B8%D1%80%D0%B5%D0%BA%D1%82%D0%BE%D1%80%D0%BE%D0%B2"
              >
                Написать в WhatsApp
              </CTAButton>
            </div>

            <div className="mt-10 pt-6 border-t border-line flex items-center gap-3 font-mono text-caption tracking-caption uppercase text-mute">
              <span className="size-1 rounded-full bg-brass" />
              Конфиденциально · NDA
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
