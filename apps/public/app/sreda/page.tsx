import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { sredaFontVars } from "./fonts";
import { ApplyForm } from "./ApplyForm";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.forumgroups.kz"),
  title: "Конфликт без разрушения · 14 августа · Астана · СРЕДА · ОПОРА",
  description:
    "Открытый день СРЕДА · ОПОРА. 14 августа 2026, Астана. Как проявлять агрессию, защищать границы, говорить прямо и при этом сохранять отношения. Живой день в группе — практика, а не лекция.",
  alternates: { canonical: "/sreda" },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Конфликт без разрушения · 14 августа · Астана",
    description:
      "Живой день в группе: увидеть свой сценарий в конфликте — и попробовать иначе.",
    url: "/sreda",
    siteName: "СРЕДА · ОПОРА",
    locale: "ru_RU",
    type: "website",
  },
};

const HEAD = "font-[family-name:var(--font-sreda-head)]";
const SERIF = "font-[family-name:var(--font-sreda-serif)]";
const MONO = "font-[family-name:var(--font-sreda-mono)]";

// Эмблема «контакт и граница»: круг, разрезанный терракотовой вертикалью.
function Mark({
  size = 160,
  fill = "#16181A",
}: {
  size?: number;
  fill?: string;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 240 240" fill="none" aria-hidden>
      <path d="M112 20 A100 100 0 0 0 112 220 Z" fill={fill} />
      <path
        d="M128 20 A100 100 0 0 1 128 220 Z"
        fill="none"
        stroke={fill}
        strokeWidth="2.5"
      />
      <line x1="120" y1="6" x2="120" y2="234" stroke="#BC4B2B" strokeWidth="2.5" />
    </svg>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <p className={`${MONO} text-[11px] tracking-[0.22em] uppercase text-[#5A5C5E]`}>
      {children}
    </p>
  );
}

// Место под рекламные пиксели (Meta / TikTok / Google).
// ID подставляются через env — без правки логики.
function PixelSlot() {
  const meta = process.env.NEXT_PUBLIC_META_PIXEL_ID;
  const gtag = process.env.NEXT_PUBLIC_GA_ID;
  return (
    <>
      {meta && (
        <Script id="sreda-meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${meta}');fbq('track','PageView');`}
        </Script>
      )}
      {gtag && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${gtag}`}
            strategy="afterInteractive"
          />
          <Script id="sreda-ga" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${gtag}');`}
          </Script>
        </>
      )}
    </>
  );
}

const FOR_WHOM = [
  {
    n: "01",
    t: "Конфликт в команде",
    b: "Напряжение с ключевым сотрудником, которое вы обходите месяцами вместо прямого разговора.",
  },
  {
    n: "02",
    t: "Партнёрский спор",
    b: "Разошлись во взглядах с партнёром, но боитесь, что честность разрушит и бизнес, и отношения.",
  },
  {
    n: "03",
    t: "Границы с близкими",
    b: "Дома соглашаетесь на то, чего не хотите, чтобы не портить отношения — а потом копится.",
  },
  {
    n: "04",
    t: "«Взрываюсь или молчу»",
    b: "Два режима: терпеть до последнего или снести всё в моменте. Середины будто нет.",
  },
];

const WHAT = [
  {
    n: "01",
    t: "Ваш реальный сценарий — на столе",
    b: "Не абстракции про «коммуникацию», а то, как именно вы ведёте себя в конфликте на самом деле.",
  },
  {
    n: "02",
    t: "Живая практика в группе",
    b: "Не лекция и не теория. Работа в контакте с другими людьми — там, где обычно и происходит конфликт.",
  },
  {
    n: "03",
    t: "Обратная связь и новая попытка",
    b: "Увидеть свой привычный ход со стороны — и в безопасной обстановке попробовать иначе.",
  },
];

const FAQ = [
  {
    q: "Это терапия?",
    a: "Нет. Это групповая практика для предпринимателей и руководителей. Не лечение и не бизнес-тренинг — пространство, где можно увидеть свой сценарий в конфликте и попробовать иначе.",
  },
  {
    q: "Обязательно ли говорить вслух?",
    a: "Нет. У каждого есть право на молчание. Вы включаетесь ровно настолько, насколько готовы. Наблюдать со стороны — тоже работа.",
  },
  {
    q: "Безопасно ли это?",
    a: "Да. Всё, что происходит в зале, остаётся в зале. Ведущие держат рамку и тайминг, без оценок и ярлыков. Никто не давит и не «вскрывает».",
  },
  {
    q: "Что если я интроверт?",
    a: "Формат это учитывает. Не нужно быть громким или открытым — достаточно быть честным с собой. Тишина и наблюдение здесь так же уместны, как и разговор.",
  },
  {
    q: "Вернут ли деньги, если не подойдёт?",
    a: "Если после начала дня поймёте, что это не ваше — обсудим индивидуально. Пишите в WhatsApp до события, все условия проговорим заранее.",
  },
];

const DETAILS = [
  ["Дата", "14 августа 2026"],
  ["Формат", "6–8 часов · практика"],
  ["Место", "Астана · [ адрес уточняется ]"],
  ["Группа", "40–50 человек"],
  ["Цена", "50 000 ₸"],
  ["Ведут", "Арслан · Танат"],
];

export default function SredaPage() {
  return (
    <div className={`${sredaFontVars} bg-[#EFEBE2] text-[#16181A] min-h-screen`}>
      <PixelSlot />

      {/* ── HEADER ─────────────────────────── */}
      <header className="absolute top-0 inset-x-0 z-40">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12 h-20 flex items-center justify-between border-b border-[#16181A]/15">
          <Link href="/" className="flex items-center gap-3">
            <Mark size={26} />
            <span className={`${HEAD} font-black text-[20px] tracking-[0.14em]`}>
              СРЕДА
            </span>
          </Link>
          <span className={`${MONO} hidden md:inline text-[11px] tracking-[0.2em] uppercase text-[#5A5C5E]`}>
            Открытый день · 14 августа · Астана
          </span>
        </div>
      </header>

      {/* ── 01 · HERO ──────────────────────── */}
      <section className="relative overflow-hidden pt-32 md:pt-40 pb-24 md:pb-32">
        <div className="pointer-events-none absolute -right-40 -top-16 hidden md:block opacity-[0.06]">
          <Mark size={620} />
        </div>
        <div className="relative mx-auto max-w-[1240px] px-6 md:px-12">
          <Label>Открытый день · Астана · 2026</Label>

          <h1
            className={`${HEAD} font-black uppercase mt-8 leading-[0.92] text-[38px] sm:text-[64px] md:text-[104px] tracking-[-0.01em]`}
          >
            Конфликт <span className="text-[#BC4B2B]">без</span>
            <br />
            разрушения
          </h1>

          <p className={`${SERIF} italic mt-8 text-[22px] md:text-[30px] leading-[1.3] max-w-[820px]`}>
            как проявлять агрессию, защищать границы, говорить прямо и при этом
            сохранять отношения
          </p>

          <p className="mt-8 max-w-[640px] font-sans text-[16px] md:text-[18px] leading-[1.6] text-[#16181A]/80">
            Живой день в группе: вы увидите свой реальный сценарий в конфликте —
            и попробуете вести себя иначе. Не лекция — практика, контакт,
            обратная связь.
          </p>

          <div className="mt-12 h-px w-full max-w-[820px] bg-[#16181A]/20" />

          <div className={`${MONO} mt-8 flex flex-wrap gap-x-8 gap-y-3 text-[13px] tracking-[0.14em] uppercase text-[#5A5C5E]`}>
            <span>14 августа 2026</span>
            <span className="text-[#16181A]/30">·</span>
            <span>Астана</span>
            <span className="text-[#16181A]/30">·</span>
            <span>6–8 часов</span>
            <span className="text-[#16181A]/30">·</span>
            <span>50 000 ₸</span>
          </div>

          <div className="mt-12 flex flex-col sm:flex-row gap-4">
            <a
              href="#apply"
              className={`${HEAD} inline-flex items-center justify-center bg-[#16181A] px-10 py-4 font-bold text-[15px] tracking-[0.08em] uppercase text-[#EFEBE2] hover:bg-[#BC4B2B] transition-colors duration-200`}
            >
              Записаться на 14 августа
            </a>
            <Link
              href="/sreda/quiz"
              className={`${HEAD} inline-flex items-center justify-center border border-[#16181A] px-10 py-4 font-bold text-[15px] tracking-[0.08em] uppercase text-[#16181A] hover:bg-[#16181A] hover:text-[#EFEBE2] transition-colors duration-200`}
            >
              Пройти тест
            </Link>
          </div>
        </div>
      </section>

      {/* ── 02 · ДЛЯ КОГО ──────────────────── */}
      <section className="border-t border-[#16181A]/15">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12 py-24 md:py-32">
          <Label>Для кого это</Label>
          <h2 className={`${HEAD} font-black uppercase mt-6 text-[36px] md:text-[60px] leading-[0.98]`}>
            Если узнали себя
          </h2>

          <div className="mt-14 grid grid-cols-1 md:grid-cols-2 border-t border-[#16181A]/15">
            {FOR_WHOM.map((b, i) => (
              <div
                key={b.n}
                className={`py-10 md:py-12 md:px-10 md:first:pl-0 border-b border-[#16181A]/15 ${
                  i % 2 === 0 ? "md:border-r" : ""
                }`}
              >
                <div className={`${MONO} text-[13px] text-[#BC4B2B]`}>{b.n}</div>
                <h3 className={`${HEAD} font-bold mt-5 text-[24px] md:text-[28px] leading-[1.1]`}>
                  {b.t}
                </h3>
                <p className="mt-4 font-sans text-[15px] leading-[1.6] text-[#16181A]/80 max-w-[440px]">
                  {b.b}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 03 · ЧТО ПРОИЗОЙДЁТ ─────────────── */}
      <section className="border-t border-[#16181A]/15 bg-[#16181A] text-[#EFEBE2]">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12 py-24 md:py-32">
          <p className={`${MONO} text-[11px] tracking-[0.22em] uppercase text-[#EFEBE2]/50`}>
            Что произойдёт в этот день
          </p>
          <h2 className={`${HEAD} font-black uppercase mt-6 text-[36px] md:text-[60px] leading-[0.98]`}>
            Не про теорию.
            <br />
            <span className="text-[#BC4B2B]">Про вас.</span>
          </h2>

          <div className="mt-14 grid grid-cols-1 md:grid-cols-3 border-t border-[#EFEBE2]/20">
            {WHAT.map((b) => (
              <div
                key={b.n}
                className="py-10 md:py-12 md:px-10 md:first:pl-0 border-b md:border-b-0 md:border-r last:md:border-r-0 border-[#EFEBE2]/20"
              >
                <div className={`${MONO} text-[13px] text-[#BC4B2B]`}>{b.n}</div>
                <h3 className={`${HEAD} font-bold mt-5 text-[22px] md:text-[26px] leading-[1.15]`}>
                  {b.t}
                </h3>
                <p className="mt-4 font-sans text-[15px] leading-[1.6] text-[#EFEBE2]/80">
                  {b.b}
                </p>
              </div>
            ))}
          </div>

          <p className={`${MONO} mt-12 text-[11px] tracking-[0.16em] uppercase text-[#EFEBE2]/50`}>
            6–8 часов · 40–50 человек · маленькая группа
          </p>
        </div>
      </section>

      {/* ── 04 · ВЕДУЩИЕ ───────────────────── */}
      <section className="border-t border-[#16181A]/15">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12 py-24 md:py-32">
          <Label>Ведущие</Label>
          <div className="mt-14 grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16">
            {[
              {
                name: "Арслан",
                role: "Стратегия · комьюнити",
                b: "Предприниматель, стратег. Держит пространство и отвечает за формат встречи.",
              },
              {
                name: "Танат",
                role: "Методология · терапия",
                b: "Отвечает за методологию, этику и безопасность процесса. Без ярлыков и диагнозов.",
              },
            ].map((p) => (
              <div key={p.name}>
                <div className="relative aspect-[4/3] border border-[#16181A]/20 bg-[#d9d4c8] flex items-center justify-center overflow-hidden">
                  <div className="opacity-25">
                    <Mark size={140} />
                  </div>
                  <span className={`${MONO} absolute bottom-4 left-4 text-[10px] tracking-[0.2em] uppercase text-[#5A5C5E]`}>
                    [ фото ]
                  </span>
                </div>
                <h3 className={`${HEAD} font-black uppercase mt-6 text-[28px] md:text-[36px]`}>
                  {p.name}
                </h3>
                <p className={`${MONO} mt-2 text-[11px] tracking-[0.18em] uppercase text-[#BC4B2B]`}>
                  {p.role}
                </p>
                <p className="mt-4 font-sans text-[15px] leading-[1.6] text-[#16181A]/80 max-w-[440px]">
                  {p.b}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 05 · КВИЗ ──────────────────────── */}
      <section className="border-t border-[#16181A]/15 bg-[#d9d4c8]">
        <div className="mx-auto max-w-[1100px] px-6 md:px-12 py-24 md:py-28 text-center">
          <Label>Не уверены, что это про вас?</Label>
          <h2 className={`${HEAD} font-black uppercase mt-6 text-[32px] md:text-[52px] leading-[1]`}>
            Какой у вас сценарий
            <br />в конфликте?
          </h2>
          <p className={`${SERIF} italic mt-6 text-[19px] md:text-[22px] text-[#16181A]/80 max-w-[560px] mx-auto`}>
            Короткий тест из 7 вопросов. В конце — честное описание вашего
            привычного сценария в конфликте. Не диагноз, а зеркало.
          </p>
          <div className="mt-10">
            <Link
              href="/sreda/quiz"
              className={`${HEAD} inline-flex items-center justify-center border border-[#16181A] px-9 py-4 font-bold text-[14px] tracking-[0.08em] uppercase text-[#16181A] hover:bg-[#16181A] hover:text-[#EFEBE2] transition-colors duration-200`}
            >
              Пройти тест
            </Link>
          </div>
        </div>
      </section>

      {/* ── 06 · ЦИТАТА ────────────────────── */}
      <section className="border-t border-[#16181A]/15 bg-[#16181A] text-[#EFEBE2]">
        <div className="mx-auto max-w-[1000px] px-6 md:px-12 py-28 md:py-40 text-center">
          <p className={`${SERIF} italic text-[26px] md:text-[40px] leading-[1.32]`}>
            «Понимание само по себе редко меняет человека. Изменения происходят
            через опыт, контакт, действие и обратную связь.»
          </p>
          <div className="mt-12 flex items-center justify-center gap-4">
            <Mark size={30} fill="#EFEBE2" />
            <span className={`${MONO} text-[11px] tracking-[0.18em] uppercase text-[#EFEBE2]/60`}>
              СРЕДА · ПРАКТИКА
            </span>
          </div>
        </div>
      </section>

      {/* ── 07 · ФОРМАТ И ДЕТАЛИ ───────────── */}
      <section className="border-t border-[#16181A]/15">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12 py-24 md:py-32">
          <Label>Формат и детали</Label>
          <div className="mt-12 grid grid-cols-2 md:grid-cols-3 border-t border-l border-[#16181A]/15">
            {DETAILS.map(([k, v]) => (
              <div key={k} className="border-b border-r border-[#16181A]/15 p-6 md:p-8">
                <div className={`${MONO} text-[10px] tracking-[0.2em] uppercase text-[#BC4B2B]`}>
                  {k}
                </div>
                <div className={`${HEAD} font-bold mt-3 text-[18px] md:text-[22px]`}>
                  {v}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 08 · FAQ ───────────────────────── */}
      <section className="border-t border-[#16181A]/15">
        <div className="mx-auto max-w-[1000px] px-6 md:px-12 py-24 md:py-32">
          <Label>Частые вопросы</Label>
          <div className="mt-12 border-t border-[#16181A]/15">
            {FAQ.map((item) => (
              <details
                key={item.q}
                className="group border-b border-[#16181A]/15 py-6"
              >
                <summary className={`${HEAD} font-bold cursor-pointer list-none flex items-center justify-between gap-6 text-[19px] md:text-[24px] leading-[1.25]`}>
                  {item.q}
                  <span className="text-[#BC4B2B] text-[26px] leading-none transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-4 font-sans text-[15px] md:text-[16px] leading-[1.65] text-[#16181A]/80 max-w-[760px]">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── 09 · ФИНАЛЬНЫЙ CTA + ФОРМА ─────── */}
      <section id="apply" className="border-t border-[#16181A]/15 bg-[#BC4B2B] text-[#EFEBE2]">
        <div className="mx-auto max-w-[900px] px-6 md:px-12 py-24 md:py-32">
          <p className={`${MONO} text-[11px] tracking-[0.22em] uppercase text-[#EFEBE2]/70`}>
            Запись на 14 августа
          </p>
          <h2 className={`${HEAD} font-black uppercase mt-6 text-[38px] md:text-[64px] leading-[0.95]`}>
            Прийти
            <br />в среду
          </h2>
          <p className={`${SERIF} italic mt-6 text-[20px] md:text-[24px] text-[#EFEBE2]/90 max-w-[560px]`}>
            Оставьте контакт — подтвердим бронь и место в переписке. Группа
            маленькая, так и задумано.
          </p>

          <div className="mt-14 bg-[#EFEBE2] text-[#16181A] p-6 md:p-10">
            <ApplyForm />
          </div>
        </div>
      </section>

      {/* ── КРОСС-НАВИГАЦИЯ ────────────────── */}
      <nav
        className="border-t border-[#16181A]/15"
        aria-label="Переходы по сайту"
      >
        <div className="mx-auto max-w-[1280px] px-6 md:px-12 py-16 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/"
            className={`${HEAD} inline-flex items-center justify-center border border-[#16181A] px-9 py-4 font-bold text-[14px] tracking-[0.08em] uppercase text-[#16181A] hover:bg-[#16181A] hover:text-[#EFEBE2] transition-colors duration-200`}
          >
            ← На главную
          </Link>
          <Link
            href="/fg"
            className={`${HEAD} inline-flex items-center justify-center bg-[#16181A] px-9 py-4 font-bold text-[14px] tracking-[0.08em] uppercase text-[#EFEBE2] hover:bg-[#BC4B2B] transition-colors duration-200`}
          >
            Другой формат · Форум-группа →
          </Link>
        </div>
      </nav>

      {/* ── FOOTER ─────────────────────────── */}
      <footer className="bg-[#16181A] text-[#EFEBE2]">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <Mark size={24} fill="#EFEBE2" />
            <span className={`${HEAD} font-black text-[18px] tracking-[0.14em]`}>
              СРЕДА · ОПОРА
            </span>
          </div>
          <div className={`${MONO} flex flex-wrap gap-x-8 gap-y-2 text-[11px] tracking-[0.18em] uppercase text-[#EFEBE2]/60`}>
            <a
              href="https://instagram.com/sreda_opora"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#BC4B2B] transition-colors"
            >
              @sreda_opora
            </a>
            <Link href="/" className="hover:text-[#BC4B2B] transition-colors">
              forumgroups.kz
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
