import { CTAButton } from "../CTAButton";
import { Orbit } from "../Orbit";

export function Hero() {
  return (
    <section
      id="top"
      className="relative pt-40 pb-24 md:pt-52 md:pb-36 overflow-hidden"
    >
      {/* Орбита-фон, правая часть, тихий слой */}
      <Orbit
        size={780}
        rings={3}
        opacity={0.12}
        className="pointer-events-none absolute -right-40 -top-20 hidden md:block"
      />
      <Orbit
        size={420}
        rings={2}
        opacity={0.08}
        className="pointer-events-none absolute -left-32 bottom-0 hidden md:block"
      />

      <div className="relative mx-auto max-w-[1240px] px-6 md:px-12">
        <p className="font-mono text-caption tracking-caption uppercase text-mute">
          — Закрытый формат · по приглашению
        </p>

        <h1 className="mt-12 font-serif font-medium leading-[0.9] text-[72px] md:text-[152px] tracking-[-0.02em]">
          Совет <span className="italic text-brass">Директоров</span>
        </h1>

        <p className="mt-6 font-mono text-caption tracking-caption uppercase text-mute">
          Private Advisory Board · By Arslan Ainakulov
        </p>

        <p className="mt-14 max-w-2xl font-sans text-[18px] md:text-[20px] leading-[1.6] text-paper/90">
          Закрытый совет директоров для предпринимателей, которым нужны{" "}
          <span className="text-paper">честная обратная связь</span>,{" "}
          <span className="text-paper">сильное окружение</span> и{" "}
          <span className="text-paper">дисциплина</span> в движении к целям.
        </p>

        <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 font-mono text-caption tracking-caption uppercase text-mute">
          <span className="flex items-center gap-3">
            <span className="size-1 rounded-full bg-brass" /> Не обучение
          </span>
          <span className="flex items-center gap-3">
            <span className="size-1 rounded-full bg-brass" /> Не нетворкинг
          </span>
          <span className="flex items-center gap-3">
            <span className="size-1 rounded-full bg-brass" /> Не терапия
          </span>
        </div>

        <div className="mt-14 flex flex-wrap gap-4">
          <CTAButton href="#apply">Пройти отбор →</CTAButton>
          <CTAButton href="#format" variant="ghost">
            Как устроено
          </CTAButton>
        </div>

        {/* Числа — типографически, через линии, без коробок */}
        <div className="mt-24 grid grid-cols-2 md:grid-cols-4 border-t border-line">
          <Stat value="8–12" label="участников" />
          <Stat value="12" label="недель" />
          <Stat value="1×" label="в неделю" />
          <Stat value="NDA" label="конфиденциально" />
        </div>
      </div>
    </section>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="py-8 md:py-10 px-2 md:px-6 border-r border-line last:border-r-0 first:pl-0 md:[&:nth-child(2)]:border-r [&:nth-child(2)]:border-line md:[&:nth-child(3)]:border-r">
      <div className="font-serif text-[44px] md:text-[64px] leading-none text-paper">
        {value}
      </div>
      <div className="mt-3 font-mono text-caption tracking-caption uppercase text-mute">
        {label}
      </div>
    </div>
  );
}
