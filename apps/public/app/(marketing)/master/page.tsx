import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { LogoMark } from "../../../components/LogoMark";
import { Orbit } from "../../../components/Orbit";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.forumgroups.kz"),
  title:
    "Психологически здоровый предприниматель · 30 мая · Астана · Совет Директоров",
  description:
    "Закрытый мастер-класс Арслана Айнакулова. 30 мая 2026, Sheraton Astana. Циклы контакта, контейнирование, работа с тенью. Без теории — только практика и правда.",
  alternates: { canonical: "/master" },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Психологически здоровый предприниматель · 30 мая · Астана",
    description:
      "Закрытая встреча. Место, где красивые объяснения заканчиваются.",
    url: "/master",
    siteName: "Совет Директоров",
    locale: "ru_RU",
    type: "website",
  },
};

const WA_HREF =
  "https://wa.me/77762773055?text=%D0%97%D0%B4%D1%80%D0%B0%D0%B2%D1%81%D1%82%D0%B2%D1%83%D0%B9%D1%82%D0%B5%21%20%D0%97%D0%B0%D0%B1%D1%80%D0%BE%D0%BD%D0%B8%D1%80%D1%83%D0%B9%D1%82%D0%B5%20%D0%BC%D0%B5%D0%BD%D1%8F%20%D0%BD%D0%B0%20%D0%9C%D0%9A%2030%20%D0%BC%D0%B0%D1%8F";

function WAButton({ children }: { children: React.ReactNode }) {
  return (
    <a
      href={WA_HREF}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center justify-center border border-brass px-9 py-4 font-mono text-caption tracking-caption uppercase text-paper hover:bg-brass hover:text-ink transition-colors duration-200"
    >
      {children}
    </a>
  );
}

function Rule() {
  return <div className="mx-auto h-px w-16 bg-brass" />;
}

const GALLERY = [
  "past-mk-11",
  "past-mk-04",
  "past-mk-09",
  "past-mk-08",
  "past-mk-01",
  "past-mk-05",
  "past-mk-06",
  "past-mk-07",
  "past-mk-10",
];

export default function MasterPage() {
  return (
    <main className="bg-ink text-paper">
      {/* ── HEADER ─────────────────────────── */}
      <header className="absolute top-0 inset-x-0 z-40">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <LogoMark size={32} />
            <span className="font-mono text-caption tracking-caption uppercase text-paper">
              Совет Директоров
            </span>
          </Link>
          <span className="hidden md:inline font-mono text-caption tracking-caption uppercase text-mute">
            Закрытая встреча · 30 мая 2026 · Астана
          </span>
        </div>
      </header>

      {/* ── 01 · HERO ──────────────────────── */}
      <section className="relative min-h-screen flex items-center overflow-hidden pt-32 pb-24">
        <Orbit
          size={820}
          rings={3}
          opacity={0.1}
          className="pointer-events-none absolute -right-48 -top-24 hidden md:block"
        />
        <Orbit
          size={440}
          rings={2}
          opacity={0.07}
          className="pointer-events-none absolute -left-32 bottom-0 hidden md:block"
        />

        <div className="relative mx-auto max-w-[1240px] px-6 md:px-12 w-full">
          <p className="font-mono text-caption tracking-caption uppercase text-mute md:hidden">
            Закрытая встреча · 30 мая 2026 · Астана
          </p>

          <h1 className="mt-10 md:mt-6 font-serif font-medium leading-[0.95] text-[56px] md:text-[112px] tracking-[-0.02em] max-w-[1100px]">
            Место, где красивые объяснения{" "}
            <span className="italic text-brass">заканчиваются</span>.
          </h1>

          <p className="mt-10 max-w-[820px] font-serif text-[26px] md:text-[36px] leading-[1.35] text-paper">
            И происходит{" "}
            <span className="italic text-brass">
              лобовое столкновение с правдой
            </span>
            .
          </p>

          <p className="mt-10 max-w-[760px] font-sans text-[16px] md:text-[18px] leading-[1.65] text-paper/75">
            Через практические упражнения и рабочую тетрадь: увидеть
            реальность, разобраться в потребностях, переключиться на опору,
            распознать механизмы прерывания циклов контакта{" "}
            <span className="text-mute">(по Перлзу)</span> и наконец
            встретиться с тенью <span className="text-mute">(по Юнгу)</span>.
          </p>

          <div className="mt-14">
            <Rule />
          </div>

          <p className="mt-10 font-mono text-caption tracking-caption uppercase text-mute">
            30 мая 2026 · Суббота · 11:00 — 15:00 · Sheraton Astana
          </p>

          <div className="mt-12">
            <WAButton>Забронировать место</WAButton>
          </div>
        </div>
      </section>

      {/* ── 02 · ЗАЧЕМ ─────────────────────── */}
      <section className="border-t border-line">
        <div className="mx-auto max-w-[1100px] px-6 md:px-12 py-28 md:py-36">
          <h2 className="font-serif font-medium text-[44px] md:text-[72px] leading-[1] tracking-[-0.01em]">
            Зачем эта встреча.
          </h2>

          <div className="mt-14 max-w-[760px] space-y-7 font-sans text-[17px] md:text-[19px] leading-[1.7] text-paper/90">
            <p>
              Большинство предпринимателей живёт в режиме бегства от себя. В
              работу. В новые проекты. В обучение. В курсы. В «у меня всё под
              контролем».
            </p>
            <p>
              Энергия утекает в незавершённые отношения, шутки вместо правды,
              маски «всемогущего». В какой-то момент перестаёшь понимать — это
              твоя жизнь или ты живёшь не свою.
            </p>
            <p>Эта встреча — про остановку.</p>
            <p className="font-serif italic text-brass text-[24px] md:text-[30px] leading-[1.35] py-2">
              Замедлиться. Увидеть правду. Иметь силы с ней работать.
            </p>
            <p>
              Циклы контакта. Механизмы прерывания. Встреча с тенью. Всё — в
              рабочей тетради и упражнениях. Без теории.
            </p>
          </div>

          <p className="mt-20 text-center max-w-[820px] mx-auto font-serif italic text-brass text-[22px] md:text-[26px] leading-[1.45]">
            Осторожно: правда бывает очень болезненной. Но на то мы и
            предприниматели — чтобы выдерживать её, а не прятаться за масками.
          </p>
        </div>
      </section>

      {/* ── 03 · ПРОГРАММА ─────────────────── */}
      <section className="border-t border-line">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12 py-28 md:py-36">
          <p className="font-mono text-caption tracking-caption uppercase text-mute">
            Программа · 3 часа работы
          </p>

          <div className="mt-16 grid grid-cols-1 md:grid-cols-3 border-t border-line">
            {[
              {
                n: "01",
                title: "Куда уходит ваша энергия.",
                sub: "Встреча с тем, что обычно прячем от себя.",
                body: "Цикл контакта. 7 механизмов прерывания: слияние, интроекция, проекция, ретрофлексия, дифлексия, эготизм, обесценивание. Практика «Что бесит / Как хочу / Как действую».",
              },
              {
                n: "02",
                title: "Как выдерживать без бегства.",
                sub: "От действия — к выдерживанию.",
                body: "Контейнирование (Бион, Винникотт). 7 минут тишины. 5 масок предпринимателя. Выход из треугольника Карпмана.",
              },
              {
                n: "03",
                title: "Кто вы, когда снимаете маски.",
                sub: "Работа с тенью.",
                body: "Концепт тени по Юнгу. Упражнение «Работа с антигероем». Интеграция.",
              },
            ].map((b) => (
              <div
                key={b.n}
                className="py-12 md:py-14 md:px-10 first:md:pl-0 last:md:pr-0 md:border-r border-line last:md:border-r-0 border-b md:border-b-0 last:border-b-0"
              >
                <div className="font-mono text-caption tracking-caption uppercase text-brass">
                  {b.n}
                </div>
                <h3 className="mt-6 font-serif text-[28px] md:text-[34px] leading-[1.1] tracking-[-0.01em]">
                  {b.title}
                </h3>
                <p className="mt-3 font-serif italic text-mute text-[18px] leading-[1.4]">
                  {b.sub}
                </p>
                <p className="mt-7 font-sans text-[15px] leading-[1.65] text-paper/85">
                  {b.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 04 · ЦИТАТА ────────────────────── */}
      <section className="border-t border-line bg-anthracite">
        <div className="mx-auto max-w-[1100px] px-6 md:px-12 py-32 md:py-44 text-center">
          <p className="font-serif italic text-brass text-[28px] md:text-[44px] leading-[1.3] max-w-[900px] mx-auto">
            «Незавершённые гештальты не оставляют нас, пока мы не вернёмся и не
            завершим их.»
          </p>
          <p className="mt-10 font-mono text-caption tracking-caption uppercase text-mute">
            — Фредерик Перлз
          </p>
        </div>
      </section>

      {/* ── 05 · КТО ВЕДЁТ ─────────────────── */}
      <section className="border-t border-line">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12 py-28 md:py-36 grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-16">
          <div className="md:col-span-5">
            <div className="relative aspect-[3/4] border border-line overflow-hidden bg-anthracite">
              <Image
                src="/master/past-mk-12.jpeg"
                alt="Арслан Айнакулов"
                fill
                quality={95}
                priority
                className="object-cover object-[center_30%] [filter:contrast(1.08)_saturate(0.92)_brightness(0.98)]"
                sizes="(min-width: 768px) 40vw, 100vw"
              />
              <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-ink/40 via-transparent to-transparent" />
            </div>
          </div>

          <div className="md:col-span-7">
            <p className="font-mono text-caption tracking-caption uppercase text-mute">
              Кто ведёт
            </p>
            <h2 className="mt-6 font-serif font-medium text-[44px] md:text-[68px] leading-[1] tracking-[-0.01em]">
              Арслан Айнакулов.
            </h2>
            <p className="mt-5 font-serif italic text-mute text-[20px] md:text-[24px] leading-[1.4]">
              Исследователь темы «психологически здоровый предприниматель».
            </p>

            <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 gap-10">
              <div>
                <p className="font-mono text-caption tracking-caption uppercase text-brass">
                  Как предприниматель
                </p>
                <ul className="mt-5 space-y-3 font-sans text-[15px] leading-[1.6] text-paper/85">
                  <li>Бизнесы — от оценочной компании до ресторанной сети</li>
                  <li>Два опыта банкротств</li>
                  <li>Наставничество и трекерство для предпринимателей</li>
                  <li>Организовывал и проводил различные тренинги</li>
                </ul>
              </div>
              <div>
                <p className="font-mono text-caption tracking-caption uppercase text-brass">
                  Как исследователь
                </p>
                <ul className="mt-5 space-y-3 font-sans text-[15px] leading-[1.6] text-paper/85">
                  <li>С детства — психология и эзотерика</li>
                  <li>Практикующий мусульманин</li>
                  <li>
                    Прошёл «Процесс Хоффмана», «Пустую Чашу» и другие школы
                  </li>
                  <li>3 года в личной терапии, более 150 часов</li>
                  <li>Обучается на гештальт-терапевта в МГИ</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 06 · ЧТО ВЫ ПОЛУЧИТЕ ───────────── */}
      <section className="border-t border-line">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12 py-28 md:py-36">
          <p className="font-mono text-caption tracking-caption uppercase text-mute">
            Что вы получите
          </p>

          <div className="mt-14 grid grid-cols-2 md:grid-cols-4 border-t border-line">
            {[
              { n: "80", t: "авторских слайдов, выстроенных в одну логику" },
              { n: "5", t: "практик прямо в зале, в рабочей тетради" },
              { n: "1", t: "авторская тетрадь, которую забираете с собой" },
              {
                n: "30",
                t: "дней работы после встречи: домашний план + личный канал с Арсланом на отметках 7, 14, 30 дней",
              },
            ].map((s, i) => (
              <div
                key={i}
                className="py-12 md:py-16 md:px-8 first:md:pl-0 last:md:pr-0 md:border-r border-line last:md:border-r-0 [&:nth-child(3)]:md:border-r border-b md:border-b-0 [&:nth-child(-n+2)]:border-b"
              >
                <div className="font-serif font-medium text-[80px] md:text-[112px] leading-none text-paper">
                  {s.n}
                </div>
                <p className="mt-6 font-sans text-[14px] leading-[1.55] text-mute max-w-[220px]">
                  {s.t}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 07 · КОНТРАКТ ЗАЛА ─────────────── */}
      <section className="border-t border-line bg-anthracite">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12 py-28 md:py-36">
          <h2 className="font-serif font-medium text-[44px] md:text-[72px] leading-[1] tracking-[-0.01em]">
            Контракт зала.
          </h2>
          <p className="mt-5 font-serif italic text-mute text-[20px] md:text-[24px] leading-[1.4]">
            8 правил, на которых держится формат.
          </p>

          <div className="mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-line">
            {[
              [
                "01",
                "Конфиденциальность",
                "Всё, что сказано в зале — остаётся в зале.",
              ],
              [
                "02",
                "Я-сообщение",
                "Говорим о себе. Не «вы все», а «у меня так».",
              ],
              [
                "03",
                "ЗООР",
                "Не Защищаемся, не Оправдываемся, не Объясняем, не Рационализируем.",
              ],
              [
                "04",
                "Правда = реальность",
                "Честность — это смотреть правде в глаза.",
              ],
              ["05", "Право на молчание", "Никто не обязан говорить вслух."],
              [
                "06",
                "Безоценочность",
                "Не комментируем. Не «лечим». Не советуем.",
              ],
              ["07", "Опыт, а не советы", "«У меня было…», «мне помогло…»."],
              [
                "08",
                "Здесь и сейчас",
                "Телефон, дела, мысли — за дверью. Тайминг.",
              ],
            ].map(([n, title, body], i) => (
              <div
                key={n}
                className="py-10 md:py-12 md:px-7 border-line border-b lg:[&:nth-child(-n+4)]:border-b sm:odd:border-r lg:[&:nth-child(4n)]:border-r-0 lg:border-r lg:[&:nth-last-child(-n+4)]:border-b-0"
              >
                <div className="font-mono text-caption tracking-caption uppercase text-brass">
                  {n}
                </div>
                <h3 className="mt-5 font-serif text-[22px] md:text-[26px] leading-[1.15] tracking-[-0.01em] uppercase">
                  {title}
                </h3>
                <p className="mt-4 font-sans text-[14px] leading-[1.6] text-paper/80">
                  {body}
                </p>
              </div>
            ))}
          </div>

          <p className="mt-16 text-center max-w-[640px] mx-auto font-serif italic text-mute text-[20px] md:text-[24px] leading-[1.4]">
            Правила — не формальность. Это то, что делает встречу возможной.
          </p>
        </div>
      </section>

      {/* ── 08 · КАК ЭТО БЫЛО ──────────────── */}
      <section className="border-t border-line">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12 py-28 md:py-36">
          <p className="font-mono text-caption tracking-caption uppercase text-mute">
            Как это было в прошлый раз
          </p>
          <h2 className="mt-6 font-serif font-medium text-[40px] md:text-[64px] leading-[1] tracking-[-0.01em] max-w-[820px]">
            Тот же зал. <span className="italic text-brass">Та же работа</span>.
          </h2>

          <div className="mt-14 grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
            {GALLERY.map((name) => (
              <div
                key={name}
                className="relative aspect-[3/4] border border-line overflow-hidden"
              >
                <Image
                  src={`/master/${name}.jpeg`}
                  alt="Мастер-класс · прошлый поток · участники"
                  fill
                  quality={90}
                  sizes="(min-width: 768px) 33vw, 50vw"
                  className="object-cover [filter:contrast(1.06)_saturate(0.9)_brightness(0.95)]"
                />
                <div className="absolute inset-0 bg-ink/25 mix-blend-multiply" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 09 · УСЛОВИЯ ───────────────────── */}
      <section className="relative border-t border-line overflow-hidden">
        <Image
          src="/master/past-mk-06.jpeg"
          alt=""
          fill
          priority={false}
          sizes="100vw"
          className="object-cover grayscale-[60%] contrast-[1.05] brightness-[0.4]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ink via-ink/70 to-ink" />
        <div className="relative mx-auto max-w-[1100px] px-6 md:px-12 py-32 md:py-44 text-center">
          <p className="font-mono text-caption tracking-caption uppercase text-mute">
            Стоимость участия
          </p>
          <div className="mt-10 font-serif font-medium text-[112px] md:text-[200px] leading-none tracking-[-0.02em] text-paper">
            50 000 <span className="text-brass">₸</span>
          </div>

          <div className="mt-14 mx-auto max-w-[640px]">
            <Rule />
          </div>

          <div className="mt-10 font-mono text-caption tracking-caption uppercase text-mute space-y-3">
            <p>Дата · 30 мая 2026, суббота</p>
            <p>Время · 11:00 — 15:00</p>
            <p>Место · Sheraton Astana</p>
          </div>

          <p className="mt-16 font-serif italic text-brass text-[22px] md:text-[28px] leading-[1.4]">
            Закрытая встреча. Мест в зале немного.
          </p>
        </div>
      </section>

      {/* ── 10 · ФИНАЛЬНЫЙ CTA ─────────────── */}
      <section className="border-t border-line bg-anthracite">
        <div className="mx-auto max-w-[900px] px-6 md:px-12 py-32 md:py-44 text-center">
          <p className="font-sans text-[20px] md:text-[26px] leading-[1.5] text-paper">
            Если узнали в тексте себя — место за вами.
            <br />
            Но не тяните решение, мест в зале мало.
            <br />
            Пишите Дархану — он подтвердит бронь.
          </p>

          <div className="mt-14">
            <WAButton>Забронировать через WhatsApp</WAButton>
          </div>

          <p className="mt-10 font-mono text-caption tracking-caption uppercase text-mute">
            Ассистент Арслана · Дархан · +7 776 277 3055
          </p>
        </div>
      </section>

      {/* ── FOOTER ─────────────────────────── */}
      <footer className="border-t border-line">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12 h-20 flex items-center justify-between font-mono text-caption tracking-caption uppercase text-mute">
          <span>Совет Директоров · By Arslan Ainakulov · 2026 · Астана</span>
          <Link href="/" className="hover:text-paper transition-colors">
            forumgroups.kz
          </Link>
        </div>
      </footer>
    </main>
  );
}
