// Нарратив флагманского лендинга «Совет Директоров».
// Язык бренда «Орбита»: тёмная премиальность, тонкие линии, mono-капсы,
// латунь как редкий акцент. Переиспользует дизайн-систему /fg, но не копирует блоки.

import { SectionLabel } from "../SectionLabel";
import { CTAButton } from "../CTAButton";
import { Orbit, ShanyrakGrid } from "../Orbit";
import { Diagram2D, Diagram3D } from "../VisionDiagram";
import { CompetencyMatrix, DecisionCycle } from "./graphics";
import { WA_APPLY } from "./constants";

const SECTION = "py-28 md:py-40 border-t border-line/50";
const WRAP = "mx-auto max-w-[1240px] px-6 md:px-12";
const H2 = "font-serif text-[44px] md:text-[80px] leading-[0.95] tracking-[-0.01em]";

// ─────────────────────────────────────────────────────────────────────────────
// HERO
export function BoardHero() {
  return (
    <section id="top" className="relative overflow-hidden pt-40 pb-28 md:pt-52 md:pb-40">
      <Orbit
        size={720}
        rings={3}
        opacity={0.1}
        className="pointer-events-none absolute -right-40 -top-24 hidden md:block"
      />
      <div className={`${WRAP} relative`}>
        <div className="font-mono text-caption tracking-caption uppercase text-mute">
          Астана · Private Advisory Board · By Arslan Ainakulov
        </div>

        <h1 className="mt-10 font-serif text-[52px] sm:text-[72px] md:text-[104px] leading-[0.92] tracking-[-0.02em] max-w-[15ch]">
          Совет <span className="italic text-brass">Директоров</span> для
          твоего бизнеса.
        </h1>

        <p className="mt-10 font-sans text-[18px] md:text-[21px] leading-[1.6] text-sand max-w-[54ch]">
          Закрытый стол из 8–12 предпринимателей, которые неделя за неделей
          разбирают твой бизнес как свой. Не клуб и не нетворкинг — постоянный
          состав, глубокие разборы и честная обратная связь.
        </p>

        <div className="mt-12 flex flex-wrap items-center gap-4">
          <CTAButton href="#apply">Пройти отбор</CTAButton>
          <CTAButton href="#members" variant="ghost">
            Члены Совета Директоров
          </CTAButton>
        </div>

        <div className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-y-8 border-t border-line pt-10">
          {[
            ["8–12", "предпринимателей за столом"],
            ["12", "недель одним составом"],
            ["1 / нед", "встреча по 4 часа"],
            ["NDA", "всё остаётся за столом"],
          ].map(([big, small]) => (
            <div key={small}>
              <div className="font-serif text-[34px] md:text-[44px] leading-none text-paper">
                {big}
              </div>
              <div className="mt-3 font-mono text-caption tracking-caption uppercase text-mute max-w-[18ch]">
                {small}
              </div>
            </div>
          ))}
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
          </div>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 02 · ИЗМЕРЕНИЕ (2D → 3D)
export function Dimension() {
  return (
    <section className={SECTION}>
      <div className={WRAP}>
        <div className="max-w-2xl">
          <SectionLabel index="02" name="Объём" />
          <h2 className={`mt-10 ${H2}`}>
            Из плоскости — <span className="italic text-brass">в объём.</span>
          </h2>
          <p className="mt-8 font-sans text-[18px] leading-[1.65] text-sand max-w-[50ch]">
            В одиночку ты видишь бизнес с одной стороны — плоско. Совет
            складывает восемь–двенадцать взглядов вокруг одной задачи, и картина
            становится объёмной. Видно то, что из твоей точки не видно в
            принципе.
          </p>
        </div>

        <div className="mt-20 grid grid-cols-1 md:grid-cols-2 gap-14 md:gap-8 items-center">
          <figure>
            <div className="mx-auto max-w-[360px]">
              <Diagram2D />
            </div>
            <figcaption className="mt-8 text-center font-mono text-caption tracking-caption uppercase text-mute">
              Один взгляд · плоско
            </figcaption>
          </figure>
          <figure>
            <div className="mx-auto max-w-[360px]">
              <Diagram3D />
            </div>
            <figcaption className="mt-8 text-center font-mono text-caption tracking-caption uppercase text-brass">
              Совет · объём
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 03 · КОМПЕТЕНЦИИ (портфель опыта)
export function Competencies() {
  return (
    <section className={SECTION}>
      <div className={WRAP}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <SectionLabel index="03" name="Портфель опыта" />
            <h2 className={`mt-10 ${H2}`}>
              Портфель <span className="italic text-brass">опыта</span> за
              одним столом.
            </h2>
            <p className="mt-8 font-sans text-[18px] leading-[1.65] text-sand max-w-[46ch]">
              За столом не консультанты и не наёмные эксперты, а предприниматели,
              которые сами прошли найм, финансы, партнёрства, масштабирование и
              переговоры. Каждый закрывает свою сильную сторону — вместе это
              портфель компетенций, который в одиночку не купить.
            </p>
            <p className="mt-6 font-sans text-[16px] leading-[1.65] text-mute max-w-[46ch]">
              Мы не обещаем по эксперту на каждую функцию в каждой группе.
              Обещаем разный сильный предпринимательский опыт и состав, собранный
              под уровень.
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
// 04 · СОСТАВ
export function Composition() {
  const rows = [
    ["Предприниматели, а не советники", "Каждый несёт ответственность за свои деньги и решения — говорит из опыта, а не из теории."],
    ["Разные отрасли", "Ограничение роста почти никогда не отраслевое. Взгляд со стороны видит то, что внутри отрасли считают нормой."],
    ["Сопоставимый уровень", "Состав собирается под уровень и совместимость — чтобы за столом были равные, а не зрители."],
    ["Взаимодополняющие сильные стороны", "Один силён в финансах, другой в продажах, третий в найме — вместе закрываете слепые зоны друг друга."],
  ];
  return (
    <section id="composition" className={SECTION}>
      <div className={WRAP}>
        <div className="max-w-2xl">
          <SectionLabel index="04" name="Состав" />
          <h2 className={`mt-10 ${H2}`}>
            Кто сидит <span className="italic text-brass">за столом.</span>
          </h2>
        </div>
        <div className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-px bg-line border border-line">
          {rows.map(([t, d]) => (
            <div key={t} className="bg-ink p-8 md:p-10">
              <h3 className="font-serif text-[24px] md:text-[28px] leading-snug text-paper">
                {t}
              </h3>
              <p className="mt-4 font-sans text-[16px] leading-[1.65] text-sand max-w-[46ch]">
                {d}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 05 · РЕШЕНИЯ
export function Decisions() {
  return (
    <section className={SECTION}>
      <div className={WRAP}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-6">
            <SectionLabel index="05" name="Решения" />
            <h2 className={`mt-10 ${H2}`}>
              Сильные <span className="italic text-brass">решения.</span>
            </h2>
            <p className="mt-8 font-sans text-[18px] leading-[1.65] text-sand max-w-[48ch]">
              Сюда приходят не за поддержкой, а за качеством решений. Ты
              приносишь реальную задачу — стол помогает увидеть её целиком,
              проверить логику на прочность и выбрать ход, за который отвечаешь
              ты.
            </p>
          </div>
          <div className="lg:col-span-5 lg:col-start-8 flex flex-col justify-end gap-6">
            {[
              ["Реальная задача", "не абстракции, а то, что решаешь прямо сейчас"],
              ["Проверка на прочность", "стол ищет противоречия и слепые зоны"],
              ["Выбор и ответственность", "решение и последствия остаются за тобой"],
            ].map(([t, d], i) => (
              <div key={t} className="flex gap-5 border-t border-line pt-6">
                <span className="font-mono text-caption tracking-caption text-brass shrink-0">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <div className="font-serif text-[22px] text-paper leading-snug">
                    {t}
                  </div>
                  <div className="mt-2 font-sans text-[15px] text-mute leading-[1.6]">
                    {d}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 06 · ЗА ПРЕДЕЛАМИ БИЗНЕСА
export function BeyondBusiness() {
  return (
    <section className={`relative overflow-hidden ${SECTION}`}>
      <ShanyrakGrid
        size={420}
        opacity={0.08}
        className="pointer-events-none absolute -left-24 top-1/2 -translate-y-1/2 hidden md:block"
      />
      <div className={`${WRAP} relative`}>
        <div className="max-w-3xl">
          <SectionLabel index="06" name="Не только цифры" />
          <h2 className={`mt-10 ${H2}`}>
            Бизнес — это <span className="italic text-brass">ты.</span>
          </h2>
          <p className="mt-8 font-sans text-[18px] md:text-[20px] leading-[1.65] text-sand max-w-[52ch]">
            70% работы — про дело: деньги, стратегия, команда, сделки. Но за
            каждым решением стоит человек, который его принимает. Поэтому 30% —
            про то, что мешает тебе как собственнику: страх, выгорание, амбиции,
            отношения с партнёрами.
          </p>
          <p className="mt-6 font-sans text-[17px] leading-[1.65] text-mute max-w-[52ch]">
            Не терапия и не коучинг. Просто честный разговор о том, что обычно
            остаётся за скобками, но напрямую влияет на бизнес.
          </p>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 07 · МЕХАНИКА
export function Mechanics() {
  const steps = [
    ["Запрос", "Один участник кладёт на стол реальную задачу или решение."],
    ["Контекст", "Коротко — цифры, ставки, что уже пробовал. Остальные слушают."],
    ["Вопросы", "Стол задаёт неудобные вопросы, вскрывает допущения и слепые зоны."],
    ["Взгляды", "Каждый делится опытом: «у меня было похоже», «я вижу противоречие»."],
    ["Решение", "Ты формулируешь ход, за который берёшь ответственность."],
    ["Возврат", "Через встречу-две стол спрашивает, что сделал и что вышло."],
  ];
  return (
    <section id="how" className={SECTION}>
      <div className={WRAP}>
        <div className="max-w-2xl">
          <SectionLabel index="07" name="Как это работает" />
          <h2 className={`mt-10 ${H2}`}>
            Механика <span className="italic text-brass">разбора.</span>
          </h2>
        </div>

        <div className="mt-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-line border border-line">
          {steps.map(([t, d], i) => (
            <div key={t} className="bg-ink p-8 md:p-10 min-h-[220px] flex flex-col">
              <span className="font-mono text-caption tracking-caption text-mute">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-8 font-serif text-[26px] text-paper leading-snug">
                {t}
              </h3>
              <p className="mt-3 font-sans text-[15px] leading-[1.6] text-sand">
                {d}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-16 border-t border-line pt-10">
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
// 08 · ОПЫТ, А НЕ СОВЕТЫ
export function ExperienceNotAdvice() {
  return (
    <section className={SECTION}>
      <div className={WRAP}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7">
            <SectionLabel index="08" name="Опыт, а не советы" />
            <h2 className={`mt-10 ${H2}`}>
              «У меня было <span className="italic text-brass">похоже.»</span>
            </h2>
          </div>
          <div className="lg:col-span-5 flex flex-col gap-6">
            <p className="font-sans text-[18px] leading-[1.65] text-sand max-w-[48ch]">
              Совет не раздаёт указаний «сделай так». Здесь говорят из
              прожитого: «у меня была похожая ситуация — вот чем закончилось», «я
              вижу здесь противоречие».
            </p>
            <p className="font-sans text-[17px] leading-[1.65] text-mute max-w-[48ch]">
              Такой формат расширяет твою картину, но не забирает у тебя
              решение. Ответственность и выбор всегда остаются за тобой.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 09 · МЕТОДОЛОГИЯ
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
          <SectionLabel index="09" name="Методология" />
          <h2 className={`mt-10 ${H2}`}>
            На чём это <span className="italic text-brass">построено.</span>
          </h2>
          <p className="mt-8 font-sans text-[18px] leading-[1.65] text-sand max-w-[50ch]">
            Формат собран из проверенных практик. Ядром служит методология
            Форум-группы, к ней добавлены элементы других подходов — каждый
            отвечает за свою часть работы.
          </p>
        </div>

        <div className="mt-16 border-t border-line">
          {methods.map(([t, d], i) => (
            <div
              key={t}
              className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 border-b border-line py-8"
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
// 10 · ЧЕГО ЗДЕСЬ НЕТ
export function WhatsNotHere() {
  const nots = [
    "Не бизнес-клуб и не нетворкинг ради знакомств.",
    "Не мужской клуб и не закрытая тусовка.",
    "Не коучинг и не терапия.",
    "Не лекции и не раздача готовых советов.",
    "Не разовая мотивация, после которой ничего не меняется.",
  ];
  return (
    <section className={SECTION}>
      <div className={WRAP}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-4">
            <SectionLabel index="10" name="Границы" />
            <h2 className={`mt-10 ${H2}`}>
              Чего здесь{" "}
              <span className="italic text-brass">нет.</span>
            </h2>
          </div>
          <div className="lg:col-span-7 lg:col-start-6">
            <ul className="border-t border-line">
              {nots.map((n) => (
                <li
                  key={n}
                  className="flex items-start gap-5 border-b border-line py-6"
                >
                  <span className="mt-1 font-mono text-caption text-brass shrink-0">
                    ✕
                  </span>
                  <span className="font-sans text-[19px] md:text-[22px] leading-snug text-paper">
                    {n}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 11 · ПРИНЦИПЫ
export function Principles() {
  const items = [
    ["Конфиденциальность", "NDA и правило: всё, что прозвучало за столом, остаётся за столом."],
    ["Честность", "Без вежливой лжи. Говорим то, что видим, — даже если это неудобно."],
    ["Ответственность", "Каждый отвечает за свои решения. Совет не решает за тебя."],
    ["Равенство", "За столом нет главных и второстепенных. Место нельзя купить статусом."],
  ];
  return (
    <section className={SECTION}>
      <div className={WRAP}>
        <div className="max-w-2xl">
          <SectionLabel index="11" name="Принципы" />
          <h2 className={`mt-10 ${H2}`}>
            Правила <span className="italic text-brass">стола.</span>
          </h2>
        </div>
        <div className="mt-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-px bg-line border border-line">
          {items.map(([t, d], i) => (
            <div key={t} className="bg-ink p-8 min-h-[240px] flex flex-col justify-between">
              <span className="font-mono text-caption tracking-caption text-mute">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <h3 className="font-serif text-[24px] text-paper leading-snug">
                  {t}
                </h3>
                <p className="mt-3 font-sans text-[15px] leading-[1.6] text-sand">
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
// 12 · ПОСТОЯННЫЙ СОСТАВ
export function PersistentComposition() {
  return (
    <section className={SECTION}>
      <div className={WRAP}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6">
            <SectionLabel index="12" name="Накопительная ценность" />
            <h2 className={`mt-10 ${H2}`}>
              Двенадцатая встреча{" "}
              <span className="italic text-brass">глубже первой.</span>
            </h2>
          </div>
          <div className="lg:col-span-5 lg:col-start-8">
            <p className="font-sans text-[18px] leading-[1.65] text-sand max-w-[48ch]">
              Группа работает одним составом весь цикл. К концу участники знают
              контекст твоего бизнеса, историю решений и повторяющиеся паттерны.
            </p>
            <p className="mt-6 font-sans text-[17px] leading-[1.65] text-mute max-w-[48ch]">
              Ценность создаётся накопительно: не нужно каждый раз объяснять всё
              заново — стол уже держит твой контекст и ответственность.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 13 · ФОРМАТ
export function Format() {
  const facts = [
    ["Участников", "8–12"],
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
          <SectionLabel index="13" name="Формат" />
          <h2 className={`mt-10 ${H2}`}>
            Как устроено <span className="italic text-brass">по факту.</span>
          </h2>
        </div>
        <div className="mt-16 grid grid-cols-2 md:grid-cols-4 border-t border-l border-line">
          {facts.map(([k, v]) => (
            <div key={k} className="border-b border-r border-line px-6 py-8 md:py-10">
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
// 14 · ОТБОР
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
            <SectionLabel index="14" name="Отбор" />
            <h2 className={`mt-10 ${H2}`}>
              Место нельзя{" "}
              <span className="italic text-brass">купить.</span>
            </h2>
            <p className="mt-8 font-sans text-[18px] leading-[1.65] text-sand max-w-[46ch]">
              Отбор в два этапа. Он защищает качество стола — и твоё, и всех
              остальных.
            </p>
            <div className="mt-10">
              <CTAButton href={WA_APPLY} external>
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
          </div>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 15 · ВЕДУЩИЙ
export function Facilitator() {
  return (
    <section id="arslan" className={SECTION}>
      <div className={WRAP}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <SectionLabel index="15" name="Ведущий" />
            <h2 className={`mt-10 ${H2}`}>
              Арслан{" "}
              <span className="italic text-brass">Айнакулов.</span>
            </h2>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <p className="font-sans text-[18px] md:text-[20px] leading-[1.65] text-sand max-w-[52ch]">
              Предприниматель с 15-летним опытом: запуск и продажа бизнесов,
              партнёрские структуры, новые концепции. Держатель процесса Совета —
              отвечает не за советы, а за то, чтобы за столом была честная,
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
          Займи место за{" "}
          <span className="italic text-brass">столом.</span>
        </h2>
        <p className="mt-8 font-sans text-[18px] md:text-[20px] leading-[1.6] text-sand max-w-[46ch] mx-auto">
          Число мест ограничено составом. Начни с личного разговора — дальше
          решаем вместе, твой это стол или нет.
        </p>
        <div className="mt-12 flex justify-center">
          <CTAButton href={WA_APPLY} external>
            Пройти отбор
          </CTAButton>
        </div>
        <div className="mt-8 font-mono text-caption tracking-caption uppercase text-mute">
          Закрытый формат · NDA · Астана
        </div>
      </div>
    </section>
  );
}
