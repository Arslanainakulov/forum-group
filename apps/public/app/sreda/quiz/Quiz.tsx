"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  mechanisms,
  questions,
  scoreAnswers,
  type Mechanism,
  type Option,
} from "./quiz.config";

const HEAD = "font-[family-name:var(--font-sreda-head)]";
const SERIF = "font-[family-name:var(--font-sreda-serif)]";
const MONO = "font-[family-name:var(--font-sreda-mono)]";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function Quiz() {
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<Mechanism[]>([]);

  // Перемешиваем варианты один раз на монтирование — порядок стабилен в рамках сессии.
  const shuffled = useMemo<Option[][]>(
    () => questions.map((q) => shuffle(q.options)),
    [],
  );

  const total = questions.length;
  const done = step >= total;

  function choose(m: Mechanism) {
    const next = [...picked, m];
    setPicked(next);
    setStep(step + 1);
  }

  function restart() {
    setPicked([]);
    setStep(0);
  }

  if (done) {
    const { primary, secondary } = scoreAnswers(picked);
    const p = mechanisms[primary];
    return (
      <div className="mx-auto max-w-[820px] px-6 md:px-12 py-20 md:py-28">
        <p className={`${MONO} text-[11px] tracking-[0.22em] uppercase text-[#BC4B2B]`}>
          Ваш сценарий в конфликте
        </p>
        <h1 className={`${HEAD} font-black uppercase mt-6 text-[34px] md:text-[56px] leading-[1]`}>
          {p.title}
        </h1>
        <p className={`${SERIF} italic mt-5 text-[22px] md:text-[28px] leading-[1.3] text-[#16181A]/90`}>
          {p.headline}
        </p>
        <p className="mt-8 font-sans text-[16px] md:text-[18px] leading-[1.7] text-[#16181A]/85">
          {p.result}
        </p>

        {secondary && (
          <div className="mt-10 border-l-2 border-[#BC4B2B] pl-5">
            <p className="font-sans text-[15px] md:text-[16px] leading-[1.6] text-[#16181A]/80">
              А ещё в вас заметно проявляется:{" "}
              <span className={`${HEAD} font-bold`}>{mechanisms[secondary].title}</span>.
            </p>
          </div>
        )}

        <div className="mt-12 h-px w-full bg-[#16181A]/20" />

        <div className="mt-12 flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <Link
            href="/sreda#apply"
            className={`${HEAD} inline-flex items-center justify-center bg-[#16181A] px-9 py-4 font-bold text-[15px] tracking-[0.08em] uppercase text-[#EFEBE2] hover:bg-[#BC4B2B] transition-colors duration-200`}
          >
            Записаться на 14 августа
          </Link>
          <button
            onClick={restart}
            className={`${MONO} text-[11px] tracking-[0.18em] uppercase text-[#5A5C5E] hover:text-[#16181A] transition-colors`}
          >
            Пройти ещё раз
          </button>
        </div>

        <p className="mt-8 font-sans text-[13px] leading-[1.6] text-[#5A5C5E] max-w-[560px]">
          Это не диагноз, а зеркало привычного паттерна. На событии 14 августа
          разбираем именно такие сценарии — в живой практике, а не в теории.
        </p>
      </div>
    );
  }

  const q = questions[step];
  const opts = shuffled[step];
  const progress = Math.round((step / total) * 100);

  return (
    <div className="mx-auto max-w-[820px] px-6 md:px-12 py-16 md:py-24">
      <div className="flex items-center justify-between">
        <p className={`${MONO} text-[11px] tracking-[0.22em] uppercase text-[#5A5C5E]`}>
          Вопрос {step + 1} из {total}
        </p>
        {step > 0 && (
          <button
            onClick={() => {
              setPicked(picked.slice(0, -1));
              setStep(step - 1);
            }}
            className={`${MONO} text-[11px] tracking-[0.18em] uppercase text-[#5A5C5E] hover:text-[#16181A] transition-colors`}
          >
            ← Назад
          </button>
        )}
      </div>

      <div className="mt-4 h-[3px] w-full bg-[#16181A]/15">
        <div
          className="h-full bg-[#BC4B2B] transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      <h2 className={`${HEAD} font-black mt-10 text-[26px] md:text-[40px] leading-[1.1]`}>
        {q.question}
      </h2>

      <div className="mt-10 grid grid-cols-1 gap-3">
        {opts.map((o) => (
          <button
            key={o.label}
            onClick={() => choose(o.mechanism)}
            className="group text-left border border-[#16181A]/25 bg-transparent px-6 py-5 font-sans text-[16px] md:text-[17px] leading-[1.5] text-[#16181A] hover:border-[#BC4B2B] hover:bg-[#16181A] hover:text-[#EFEBE2] transition-colors duration-150"
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
