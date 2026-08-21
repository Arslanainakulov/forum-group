import type { Metadata } from "next";
import Link from "next/link";
import { Lora, Inter, JetBrains_Mono } from "next/font/google";

const uSerif = Lora({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  variable: "--font-u-serif",
  display: "swap",
});
const uSans = Inter({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500"],
  variable: "--font-u-sans",
  display: "swap",
});
const uMono = JetBrains_Mono({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500"],
  variable: "--font-u-mono",
  display: "swap",
});
const uFontVars = `${uSerif.variable} ${uSans.variable} ${uMono.variable}`;

export const metadata: Metadata = {
  metadataBase: new URL("https://www.forumgroups.kz"),
  title: "Совет Директоров — закрытые пространства для предпринимателей",
  description:
    "Совет Директоров — закрытые пространства, где предприниматели и руководители работают среди равных. Два формата: для дела и для себя.",
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
};

const SERIF = "font-[family-name:var(--font-u-serif)]";
const SANS = "font-[family-name:var(--font-u-sans)]";
const MONO = "font-[family-name:var(--font-u-mono)]";

function Mark() {
  return (
    <svg
      width="34"
      height="34"
      viewBox="0 0 34 34"
      fill="none"
      role="img"
      aria-label="Совет Директоров"
    >
      <circle cx="17" cy="17" r="16" stroke="#16181A" strokeWidth="1.4" />
      <path d="M17 1 A16 16 0 0 1 17 33 Z" fill="#16181A" />
    </svg>
  );
}

const DOORS = [
  {
    no: "01",
    title: "Совет Директоров",
    href: "/fg",
    text: "Закрытое пространство для вашего бизнеса. Круг равных, честный разбор и дисциплина в движении к целям.",
    accent: false,
  },
  {
    no: "02",
    title: "СРЕДА",
    href: "/sreda",
    text: "Живая практика для тех, кто хочет выдерживать конфликт, ставить границы и не разрушать отношения.",
    accent: true,
  },
];

export default function HomePage() {
  return (
    <div
      className={`${uFontVars} ${SANS} min-h-screen flex flex-col bg-[#EFEBE2] text-[#16181A]`}
    >
      <main className="flex-1 flex flex-col justify-center w-full max-w-[920px] mx-auto px-[clamp(22px,5vw,40px)] py-[clamp(28px,6vw,72px)]">
        {/* Знак + вордмарк */}
        <div className="flex items-center gap-[14px] mb-[clamp(40px,9vh,88px)]">
          <Mark />
          <span className="flex flex-col leading-none">
            <span
              className={`${MONO} text-[13px] tracking-[0.32em] uppercase text-[#16181A]`}
            >
              Совет&nbsp;Директоров
            </span>
            <span
              className={`${MONO} mt-[6px] text-[9px] tracking-[0.28em] uppercase text-[#6A665D]`}
            >
              Private Advisory Board
            </span>
          </span>
        </div>

        {/* Подводка */}
        <section className="max-w-[620px] mb-[clamp(36px,7vh,60px)]">
          <div
            className={`${MONO} text-[11px] tracking-[0.28em] uppercase text-[#6A665D] mb-[22px]`}
          >
            Астана · закрытый формат
          </div>
          <h1
            className={`${SERIF} font-medium text-[clamp(28px,5.2vw,44px)] leading-[1.22] tracking-[-0.01em] mb-[22px]`}
          >
            Закрытые пространства, где предприниматели и&nbsp;руководители
            работают среди равных.
          </h1>
          <p className="text-[clamp(15px,2.4vw,17px)] leading-[1.6] text-[#6A665D] max-w-[560px]">
            Мы верим, что человека меняет не понимание, а{" "}
            <em className={`${SERIF} italic text-[#16181A]`}>
              опыт, контакт и честная обратная связь
            </em>
            . Два формата — один для дела, другой для себя.
          </p>
        </section>

        {/* Две двери */}
        <nav className="grid grid-cols-1 sm:grid-cols-2 gap-[clamp(14px,2vw,20px)] mt-[8px]">
          {DOORS.map((d) => (
            <Link
              key={d.no}
              href={d.href}
              className="group relative flex flex-col bg-[#F5F2EC] border border-[#D8D2C6] p-[clamp(22px,3vw,30px)] min-h-[190px] transition-[border-color,transform] duration-[250ms] ease-out hover:border-[#16181A] hover:-translate-y-[2px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#BC4B2B] focus-visible:outline-offset-[3px]"
            >
              <span
                className={`${MONO} text-[11px] tracking-[0.24em] text-[#6A665D]`}
              >
                {d.no}
              </span>
              <h2
                className={`${SERIF} font-medium text-[clamp(22px,3.4vw,27px)] tracking-[0.01em] mt-[16px] mb-[10px]`}
              >
                {d.title}
              </h2>
              <p className="text-[14.5px] leading-[1.55] text-[#6A665D]">
                {d.text}
              </p>
              <span
                className={`${MONO} mt-auto pt-[20px] flex items-center gap-[9px] text-[11px] tracking-[0.16em] uppercase ${
                  d.accent ? "text-[#BC4B2B]" : "text-[#16181A]"
                }`}
              >
                Войти{" "}
                <span className="inline-block transition-transform duration-[250ms] ease-out group-hover:translate-x-[5px]">
                  →
                </span>
              </span>
            </Link>
          ))}
        </nav>
      </main>

      <footer className="border-t border-[#D8D2C6]">
        <div
          className={`${MONO} max-w-[920px] mx-auto px-[clamp(22px,5vw,40px)] py-[20px] flex flex-wrap items-center justify-between gap-4 text-[11px] tracking-[0.14em] uppercase text-[#6A665D]`}
        >
          <span>Арслан Айнакулов · Астана · 2026</span>
          <a
            href="https://wa.me/77019796928"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#6A665D] hover:text-[#16181A] transition-colors"
          >
            Связаться
          </a>
        </div>
      </footer>
    </div>
  );
}
