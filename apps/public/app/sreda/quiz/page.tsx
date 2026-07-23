import type { Metadata } from "next";
import Link from "next/link";
import { sredaFontVars } from "../fonts";
import { Quiz } from "./Quiz";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.forumgroups.kz"),
  title: "Какой у вас сценарий в конфликте? · Тест · СРЕДА · ОПОРА",
  description:
    "Короткий тест из 7 вопросов. В конце — честное описание вашего привычного сценария в конфликте. Не диагноз, а зеркало.",
  alternates: { canonical: "/sreda/quiz" },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Какой у вас сценарий в конфликте?",
    description: "7 вопросов — и честное описание вашего паттерна в конфликте.",
    url: "/sreda/quiz",
    siteName: "СРЕДА · ОПОРА",
    locale: "ru_RU",
    type: "website",
  },
};

const HEAD = "font-[family-name:var(--font-sreda-head)]";
const MONO = "font-[family-name:var(--font-sreda-mono)]";

function Mark({ size = 26, fill = "#16181A" }: { size?: number; fill?: string }) {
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

export default function SredaQuizPage() {
  return (
    <div className={`${sredaFontVars} bg-[#EFEBE2] text-[#16181A] min-h-screen`}>
      <header className="border-b border-[#16181A]/15">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12 h-20 flex items-center justify-between">
          <Link href="/sreda" className="flex items-center gap-3">
            <Mark size={26} />
            <span className={`${HEAD} font-black text-[20px] tracking-[0.14em]`}>
              СРЕДА
            </span>
          </Link>
          <Link
            href="/sreda"
            className={`${MONO} text-[11px] tracking-[0.2em] uppercase text-[#5A5C5E] hover:text-[#16181A] transition-colors`}
          >
            ← На страницу события
          </Link>
        </div>
      </header>

      <Quiz />

      {/* Кросс-навигация: на главную и на второй формат */}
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
    </div>
  );
}
