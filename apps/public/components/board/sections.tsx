// Нарратив флагманского лендинга «Совет Директоров».
// Язык бренда «Орбита»: тёмная премиальность, тонкие линии, mono-капсы,
// латунь как редкий акцент. Переиспользует дизайн-систему /fg, но не копирует блоки.

import { SectionLabel } from "../SectionLabel";
import { CTAButton } from "../CTAButton";
import { Orbit } from "../Orbit";
import { Diagram2D, Diagram3D } from "../VisionDiagram";
import { CompetencyMatrix, DecisionCycle } from "./graphics";
import { WA_APPLY } from "./constants";
import { BOARD_START_LABEL } from "./start-date";
import { ApplyForm } from "./ApplyForm";

// Пока доставка заявок и политика не настроены, показываем только WhatsApp.
const BOARD_FORM_ENABLED = process.env.BOARD_FORM_ENABLED === "true";

const SECTION = "py-20 md:py-28 border-t border-line/50";
const WRAP = "mx-auto max-w-[1240px] px-6 md:px-12";
const H2 = "font-serif text-[44px] md:text-[80px] leading-[0.95] tracking-[-0.01em]";

// ─────────────────────────────────────────────────────────────────────────────
// HERO
export function BoardHero() {
  return (
    <section id="top" className="relative overflow-hidden pt-32 pb-20 md:pt-40 md:pb-28">
      <Orbit
        size={720}
        rings={3}
        opacity={0.1}
        className="pointer-events-none absolute -right-40 -top-24 hidden md:block"
      />
      <div className={`${WRAP} relative`}>
        <div className="whitespace-nowrap font-mono text-[9px] tracking-[0.04em] uppercase text-mute sm:text-caption sm:tracking-caption">
          Private Advisory Board · By Arslan Ainakulov
        </div>

        <h1 className="mt-10 font-serif text-[52px] sm:text-[72px] md:text-[104px] leading-[0.92] tracking-[-0.02em]">
          Совет <span className="italic text-brass">Директоров</span>
        </h1>

        <div className="mt-10 grid max-w-[760px] grid-cols-3 gap-3 border-y border-line py-6 md:gap-10 md:py-8">
          {[["1", "цель"], ["3", "месяца"], ["12", "зрелых предпринимателей"]].map(([number, label]) => (
            <div key={number} className="min-w-0">
              <div className="font-serif text-[42px] leading-none text-paper md:text-[62px]">{number}</div>
              <div className="mt-2 font-mono text-[10px] uppercase leading-snug tracking-[0.08em] text-mute md:text-caption md:tracking-caption">{label}</div>
            </div>
          ))}
        </div>
        <p className="mt-7 max-w-[53ch] font-sans text-[17px] leading-[1.6] text-sand md:text-[20px]">
          Поле правды · Дисциплина · Постоянный состав · Глубокие разборы · Честная обратная связь
        </p>

        <div className="mt-9 flex flex-wrap items-center gap-4">
          <CTAButton href="#apply" place="hero">Пройти отбор</CTAButton>
          <CTAButton href="#members" variant="ghost">
            Члены Совета Директоров
          </CTAButton>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 01 · ПРОБЛЕМА
export function Problem() {
  return (
    <section id="problem" className={SECTION}>
      <div className={WRAP}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <SectionLabel index="01" name="Проблема" />
            <h2 className={`mt-10 ${H2}`}>
              На вершине <span className="italic text-brass">одиноко.</span>
            </h2>
          </div>
          <div className="lg:col-span-6 lg:col-start-7 flex flex-col justify-end">
            <p className="font-sans text-[18px] md:text-[20px] leading-[1.65] text-sand max-w-[52ch]">
              Чем крупнее бизнес, тем меньше людей, с кем можно говорить
              честно. Команда ждёт решений, а не сомнений. Партнёры внутри
              сделки. Семья — не про цифры. Консультант считает по часам.
            </p>
            <p className="mt-6 font-sans text-[18px] md:text-[20px] leading-[1.65] text-mute max-w-[52ch]">
              В итоге самые важные решения ты принимаешь в одиночку — на своём
              же ограниченном взгляде. Не потому что не хватает ума. Потому что
              не хватает угла зрения.
            </p>
            <p className="mt-6 font-sans text-[17px] leading-[1.65] text-sand max-w-[52ch]">Один взгляд показывает одну сторону задачи. В кругу разные взгляды складывают объёмную картину.</p>
          </div>
        </div>
        <div className="mt-12 grid grid-cols-2 items-center gap-4 md:mt-16 md:gap-8">
          <figure><div className="mx-auto max-w-[300px]"><Diagram2D /></div><figcaption className="mt-3 text-center font-mono text-[10px] uppercase tracking-[0.08em] text-mute md:mt-6 md:text-caption md:tracking-caption">Один взгляд · плоско</figcaption></figure>
          <figure><div className="mx-auto max-w-[300px]"><Diagram3D /></div><figcaption className="mt-3 text-center font-mono text-[10px] uppercase tracking-[0.08em] text-brass md:mt-6 md:text-caption md:tracking-caption">Совет · объём</figcaption></figure>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 02 · КТО В КРУГУ
export function Competencies() {
  return (
    <section className={SECTION}>
      <div className={WRAP}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <SectionLabel index="02" name="Кто в кругу" />
            <h2 className={`mt-10 ${H2}`}>
              Опыт <span className="italic text-brass">в одном круге.</span>
            </h2>
            <p className="mt-8 font-sans text-[18px] leading-[1.65] text-sand max-w-[46ch]">
              В кругу — предприниматели из разных отраслей. Они прошли найм,
              финансы, партнёрства и масштабирование на собственном опыте.
            </p>
          </div>
          <div className="lg:col-span-6 lg:col-start-7 flex items-center">
            <div className="w-full">
              <CompetencyMatrix />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 04 · МЕХАНИКА
export function Mechanics() {
  const steps = [
    ["Запрос", "Один участник выносит в круг реальную задачу или решение."],
    ["Контекст", "Коротко — цифры, ставки, что уже пробовал. Остальные слушают."],
    ["Вопросы", "Участники задают неудобные вопросы, вскрывают допущения и слепые зоны."],
    ["Взгляды", "Каждый делится опытом: «у меня было похоже», «я вижу противоречие»."],
    ["Решение", "Ты формулируешь ход, за который берёшь ответственность."],
    ["Возврат", "Через встречу-две круг возвращается к результату."],
  ];
  return (
    <section id="how" className={SECTION}>
      <div className={WRAP}>
        <div className="max-w-2xl">
          <SectionLabel index="04" name="Механика разбора" />
          <h2 className={`mt-10 ${H2}`}>
            Механика <span className="italic text-brass">разбора.</span>
          </h2>
        </div>
        <p className="mt-8 max-w-[58ch] font-sans text-[18px] leading-relaxed text-sand">Ты приносишь важное решение. Круг проверяет логику, задаёт вопросы и делится опытом. Выбор и ответственность остаются за тобой.</p>

        <div className="mt-12 grid grid-cols-2 lg:grid-cols-3 gap-px bg-line border border-line">
          {steps.map(([t, d], i) => (
            <div key={t} className="bg-ink p-5 md:p-8 min-h-[180px] flex flex-col">
              <span className="font-mono text-caption tracking-caption text-mute">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-5 font-serif text-[21px] md:text-[26px] text-paper leading-snug">
                {t}
              </h3>
              <p className="mt-2 font-sans text-[13px] md:text-[15px] leading-[1.5] text-sand">
                {d}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-12 border-t border-line pt-8">
          <div className="font-mono text-caption tracking-caption uppercase text-mute mb-6">
            Цикл Совета
          </div>
          <DecisionCycle />
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 06 · МЕТОДОЛОГИЯ
export function Methods() {
  const methods = [
    ["Peer Advisory", "Разбор задач среди равных — предприниматели помогают предпринимателю."],
    ["Mastermind", "Регулярность и ответственность перед постоянным составом."],
    ["Трекерство", "Фокус на цели, движение от встречи к встрече, возврат к результату."],
    ["Групповая динамика", "Работа с тем, как ведёт себя человек и группа под давлением."],
    ["Гештальт-подход", "Честный контакт здесь-и-сейчас, без ролей и масок."],
  ];
  return (
    <section className={SECTION}>
      <div className={WRAP}>
        <div className="max-w-2xl">
          <SectionLabel index="06" name="Методология" />
          <h2 className={`mt-10 ${H2}`}>
            На чём это <span className="italic text-brass">построено.</span>
          </h2>
          <p className="mt-8 font-sans text-[18px] leading-[1.65] text-sand max-w-[50ch]">
            Формат собран из проверенных практик. Ядром служит методология
            Форум-группы, к ней добавлены элементы других подходов — каждый
            отвечает за свою часть работы.
          </p>
        </div>

        <div className="mt-12 border-t border-line">
          {methods.map(([t, d], i) => (
            <div
              key={t}
              className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-8 border-b border-line py-5 md:py-6"
            >
              <div className="md:col-span-1 font-mono text-caption tracking-caption text-mute">
                {String(i + 1).padStart(2, "0")}
              </div>
              <div className="md:col-span-4 font-serif text-[24px] text-paper leading-snug">
                {t}
              </div>
              <div className="md:col-span-7 font-sans text-[16px] leading-[1.65] text-sand max-w-[54ch]">
                {d}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 05 · РАМКА КРУГА
export function Principles() {
  const items = [
    ["Конфиденциальность", "NDA и правило: всё, что прозвучало в кругу, остаётся в кругу."],
    ["Честность", "Без вежливой лжи. Говорим то, что видим, — даже если это неудобно."],
    ["Ответственность", "Каждый отвечает за свои решения. Совет не решает за тебя."],
    ["Равенство", "В кругу нет главных и второстепенных. Место нельзя купить статусом."],
  ];
  return (
    <section className={SECTION}>
      <div className={WRAP}>
        <div className="max-w-2xl">
          <SectionLabel index="05" name="Рамка круга" />
          <h2 className={`mt-10 ${H2}`}>
            Правила <span className="italic text-brass">круга.</span>
          </h2>
        </div>
        <p className="mt-8 font-mono text-[11px] leading-relaxed tracking-caption text-mute">Не бизнес-клуб · не нетворкинг · не коучинг · не лекции · не мотивация.</p>
        <p className="mt-4 font-sans text-[15px] leading-relaxed text-mute">70% работы — бизнес; 30% — то, что влияет на решения собственника.</p>
        <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-px bg-line border border-line">
          {items.map(([t, d], i) => (
            <div key={t} className="bg-ink p-5 md:p-8 min-h-[210px] flex flex-col justify-between">
              <span className="font-mono text-caption tracking-caption text-mute">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <h3 className="font-serif text-[20px] md:text-[24px] text-paper leading-snug">
                  {t}
                </h3>
                <p className="mt-2 font-sans text-[13px] md:text-[15px] leading-[1.5] text-sand">
                  {d}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 07 · ФОРМАТ
export function Format() {
  const facts = [
    ["Участников", "12"],
    ["Длительность", "12 недель"],
    ["Периодичность", "1 раз в неделю"],
    ["Встреча", "4 часа"],
    ["Состав", "фиксированный"],
    ["Город", "Астана"],
    ["Конфиденциальность", "NDA"],
    ["Отбор", "в два этапа"],
  ];
  return (
    <section className={SECTION}>
      <div className={WRAP}>
        <div className="max-w-2xl">
          <SectionLabel index="07" name="Формат" />
          <h2 className={`mt-10 ${H2}`}>
            Как устроено <span className="italic text-brass">по факту.</span>
          </h2>
        </div>
        <p className="mt-8 font-sans text-[17px] leading-relaxed text-sand">Состав не меняется весь цикл — к двенадцатой встрече круг знает контекст твоего бизнеса без пересказа.</p>
        <p className="mt-4 font-mono text-caption tracking-caption uppercase text-brass">Ближайший старт — {BOARD_START_LABEL}</p>
        <div className="mt-12 grid grid-cols-2 md:grid-cols-4 border-t border-l border-line">
          {facts.map(([k, v]) => (
            <div key={k} className="border-b border-r border-line px-4 py-5 md:px-6 md:py-7">
              <div className="font-mono text-caption tracking-caption uppercase text-mute">
                {k}
              </div>
              <div className="mt-4 font-serif text-[26px] md:text-[32px] text-paper leading-none">
                {v}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 08 · ОТБОР
export function Selection() {
  return (
    <section id="apply" className={`relative overflow-hidden ${SECTION}`}>
      <Orbit
        size={640}
        rings={2}
        opacity={0.1}
        className="pointer-events-none absolute -left-40 -bottom-24 hidden md:block"
      />
      <div className={`${WRAP} relative`}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <SectionLabel index="08" name="Отбор" />
            <h2 className={`mt-10 ${H2}`}>
              Место нельзя{" "}
              <span className="italic text-brass">купить.</span>
            </h2>
            <p className="mt-8 font-sans text-[18px] leading-[1.65] text-sand max-w-[46ch]">
              Отбор в два этапа. Он защищает качество круга — и твоё, и всех
              остальных.
            </p>
            <p className="mt-8 font-mono text-caption tracking-caption uppercase text-brass">Группа 4 — старт {BOARD_START_LABEL}.</p>
            <p className="mt-4 font-sans text-[17px] leading-relaxed text-sand">Двенадцать недель цикла закрывают остаток года: последняя встреча — в декабре. Решения, с которыми вы войдёте в следующий год, принимаются сейчас.</p>
            <p className="mt-6 font-sans text-[15px] leading-relaxed text-mute">Участие платное, стоимость обсуждается на личном разговоре. Место нельзя купить: оплата — после отбора, не вместо него.</p>
            <div className="mt-10">
              <CTAButton href={WA_APPLY} external place="selection">
                Пройти отбор в WhatsApp
              </CTAButton>
            </div>
          </div>
          <div className="lg:col-span-6 lg:col-start-7 flex flex-col gap-6">
            {[
              ["Личный разговор", "С Арсланом: уровень, запрос, ценности, готовность работать открыто."],
              ["Совместимость с составом", "Подбор под конкретную группу — по уровню и взаимодополняющим сильным сторонам."],
            ].map(([t, d], i) => (
              <div key={t} className="border-t border-line pt-8">
                <div className="flex items-baseline gap-5">
                  <span className="font-serif text-[40px] text-brass leading-none">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3 className="font-serif text-[26px] text-paper leading-snug">
                      {t}
                    </h3>
                    <p className="mt-3 font-sans text-[16px] leading-[1.65] text-sand max-w-[46ch]">
                      {d}
                    </p>
                  </div>
                </div>
              </div>
            ))}
            {BOARD_FORM_ENABLED && <ApplyForm />}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ВЕДУЩИЙ
export function Facilitator() {
  return (
    <section id="arslan" className={SECTION}>
      <div className={WRAP}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <div className="font-mono text-caption tracking-caption uppercase text-brass">Ведущий</div>
            <h2 className={`mt-10 ${H2}`}>
              Арслан{" "}
              <span className="italic text-brass">Айнакулов.</span>
            </h2>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <p className="font-sans text-[18px] md:text-[20px] leading-[1.65] text-sand max-w-[52ch]">
              Предприниматель с опытом с 2009 года: запуск и развитие бизнесов,
              партнёрские структуры, новые концепции. Держатель процесса Совета —
              отвечает не за советы, а за то, чтобы в кругу была честная,
              глубокая и безопасная работа.
            </p>
            <p className="mt-6 font-sans text-[17px] leading-[1.65] text-mute max-w-[52ch]">
              Ведёт формат сам: собирает состав, держит рамку и следит, чтобы
              каждый разбор доходил до сильного решения, а не растворялся в
              разговоре.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ФИНАЛЬНЫЙ CTA
export function FinalCTA() {
  return (
    <section className={`relative overflow-hidden ${SECTION}`}>
      <Orbit
        size={760}
        rings={3}
        opacity={0.12}
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
      />
      <div className={`${WRAP} relative text-center`}>
        <h2 className="font-serif text-[44px] md:text-[88px] leading-[0.95] tracking-[-0.02em] max-w-[16ch] mx-auto">
          Круг собирается <span className="italic text-brass">под уровень.</span>
        </h2>
        <p className="mt-8 font-sans text-[18px] md:text-[20px] leading-[1.6] text-sand max-w-[46ch] mx-auto">
          Если бизнес не первый год, а решения стоят дорого — начните с разговора. Если вы ищете знакомства и среду, это не тот формат.
        </p>
        <div className="mt-12 flex justify-center">
          <CTAButton href={WA_APPLY} external place="final">
            Пройти отбор
          </CTAButton>
        </div>
        {BOARD_FORM_ENABLED && <p className="mt-8 font-sans text-[15px] text-sand">Не пишете в мессенджеры — <a href="#apply-form" className="text-brass underline underline-offset-4">оставьте контакт, напишу сам</a>.</p>}
        <div className="mt-8 font-mono text-caption tracking-caption uppercase text-mute">
          Закрытый формат · NDA · Астана
        </div>
      </div>
    </section>
  );
}
