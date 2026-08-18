"use client";

import { useState } from "react";
import { FeedbackQuizRunner } from "./FeedbackQuizRunner";

export function FeedbackApp() {
  const [started, setStarted] = useState(false);

  if (started) return <FeedbackQuizRunner />;

  return (
    <div className="step-enter">
      <p className="font-mono text-[11px] tracking-[0.28em] uppercase text-mute mb-3">Форум-группа · Анонимно</p>
      <h1 className="font-serif text-h2 mb-5" style={{ textWrap: "balance" }}>
        Анонимная обратная связь по форум-группе
      </h1>
      <p className="text-sand text-sm leading-relaxed mb-3">
        Анкета полностью анонимная. Мне здесь нужна не благодарность и не «правильные» ответы — нужна максимально
        честная обратная связь для улучшения форум-группы.
      </p>
      <p className="text-sand text-sm leading-relaxed mb-8">
        Я пересобираю следующий цикл форум-группы и хочу понять, что действительно работает, что нужно убрать, а
        что усилить.
      </p>
      <button
        type="button"
        onClick={() => setStarted(true)}
        className="min-h-[48px] inline-flex items-center gap-2 px-8 py-3 rounded-full bg-brass text-ink text-sm font-medium tracking-wide transition-colors hover:bg-[#caa162]"
      >
        Начать <span aria-hidden>→</span>
      </button>
      <p className="mt-6 font-mono text-[11px] leading-relaxed tracking-[0.02em] text-mute">
        22 вопроса · 5–8 минут · ответы никак не связаны с твоим аккаунтом
      </p>
    </div>
  );
}
