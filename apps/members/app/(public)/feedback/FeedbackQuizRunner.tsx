"use client";

// Step engine for the anonymous feedback quiz. Deliberately simpler than
// app/cycle/forms/[assignmentId]/QuizRunner.tsx in one specific way: no per-answer
// autosave network round trip. That quiz autosaves because a participant's submissionId
// identifies them and losing a half-filled weekly quiz is a real cost worth a network call
// per keystroke-settle. This survey is anonymous by design — there is no submissionId to
// autosave against, and adding one would mean either identifying the respondent or
// reinventing a session just to key a draft, which defeats the point. Instead the whole
// answer set lives in localStorage only (never leaves the browser until final submit), so a
// refresh or an accidental tab close doesn't lose progress, and nothing is written to the
// server until the very last "Отправить".
//
// Every question is optional — no required-field validation, unlike the internal quiz. This
// survey's own framing is "не благодарность и не «правильные» ответы, нужна максимально
// честная обратная связь" (вопросы.md) — forcing answers to get past a screen works against
// that and inflates the dropout at whichever question someone doesn't want to answer.

import { useEffect, useMemo, useState } from "react";
import { FEEDBACK_QUESTIONS } from "../../../server/feedback/questions";
import { submitAnonymousFeedbackAction } from "../../../server/feedback/actions";
import { FollowUpField, QuestionField } from "./FeedbackFields";

const DRAFT_KEY = "fg_feedback_draft_v1";

type Answers = Record<string, unknown>;

function loadDraft(): { step: number; answers: Answers } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && typeof parsed.step === "number" && parsed.answers) {
      return { step: parsed.step, answers: parsed.answers };
    }
  } catch {
    // Corrupt/unavailable localStorage — start fresh rather than throwing.
  }
  return null;
}

export function FeedbackQuizRunner() {
  const total = FEEDBACK_QUESTIONS.length;
  // `ready` gates both "have we hydrated from localStorage yet" and the persist effect
  // below. It has to be state, not a ref flipped inside the hydration effect: a ref
  // mutates synchronously, so a ref-gated persist effect can still observe it as already
  // "hydrated" on the very same commit the hydration effect's setStep/setAnswers calls are
  // merely scheduled (not yet applied) — and writes the still-stale step/answers right back
  // over the just-loaded draft, undoing it before it's ever rendered. Gating on state instead
  // means the persist effect only ever runs in a render where `ready` and the hydrated
  // step/answers landed together.
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [direction, setDirection] = useState<"fwd" | "back">("fwd");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  // Load any saved draft once, client-side only (localStorage doesn't exist during SSR).
  useEffect(() => {
    const draft = loadDraft();
    if (draft) {
      setStep(Math.min(Math.max(draft.step, 0), total - 1));
      setAnswers(draft.answers);
    }
    setReady(true);
  }, [total]);

  // Persist on every change, but only once `ready` itself has committed — otherwise the
  // very first render (empty state) would immediately overwrite a real saved draft.
  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ step, answers }));
    } catch {
      // Best-effort only — a full/blocked localStorage shouldn't break the quiz.
    }
  }, [ready, step, answers]);

  const question = FEEDBACK_QUESTIONS[step];

  const progressPct = useMemo(() => Math.round(((step + 1) / total) * 100), [step, total]);

  function goNext() {
    if (step >= total - 1) {
      void handleSubmit();
      return;
    }
    setDirection("fwd");
    setStep((s) => s + 1);
  }

  function goBack() {
    if (step === 0) return;
    setDirection("back");
    setStep((s) => s - 1);
  }

  async function handleSubmit() {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const result = await submitAnonymousFeedbackAction(answers);
      if (result.ok) {
        setSubmitted(true);
        try {
          window.localStorage.removeItem(DRAFT_KEY);
        } catch {
          // Non-fatal — the draft key expiring naturally on next visit is fine.
        }
      } else {
        setSubmitError("Не получилось отправить — попробуй ещё раз.");
      }
    } catch {
      setSubmitError("Ошибка отправки — проверь связь и попробуй снова.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!ready) return null;

  if (submitted) {
    return (
      <div className="step-enter text-center py-10">
        <div className="w-12 h-12 rounded-full border border-brass/40 bg-brass/10 flex items-center justify-center mx-auto mb-5 text-brass">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M4 10.5L8 14.5L16 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <p className="font-serif text-2xl mb-2 text-brass">Спасибо</p>
        <p className="text-sand text-sm max-w-[420px] mx-auto leading-relaxed">
          Ответ отправлен анонимно. Он никак не связан с твоим аккаунтом — спасибо за честность.
        </p>
      </div>
    );
  }

  const animClass = direction === "fwd" ? "step-enter-fwd" : "step-enter-back";

  return (
    <div>
      <div className="mb-8">
        <div className="flex justify-between font-mono text-[11px] tracking-wide text-mute mb-2 tabular-nums">
          <span>
            Вопрос {step + 1} из {total}
          </span>
          <span>{progressPct}%</span>
        </div>
        <div className="h-[3px] bg-line rounded-full overflow-hidden">
          <div className="h-full bg-brass rounded-full transition-[width] duration-300 ease-out" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      <div key={question.key} className={animClass}>
        {question.section && (
          <p className="font-mono text-[11px] tracking-[0.2em] uppercase text-brass mb-3">{question.section}</p>
        )}
        <p className="font-serif text-[22px] sm:text-[26px] leading-snug mb-2" style={{ textWrap: "balance" }}>
          {question.text}
        </p>
        {question.helpText && <p className="text-sm text-mute mb-6 leading-relaxed">{question.helpText}</p>}

        <div className="mb-6">
          <QuestionField
            question={question}
            value={answers[question.key]}
            onChange={(v) => setAnswers((a) => ({ ...a, [question.key]: v }))}
          />
        </div>

        {question.followUp && (
          <div className="mt-8 pt-6 border-t border-line">
            <p className="font-serif text-lg leading-snug mb-4">{question.followUp.text}</p>
            <FollowUpField
              followUp={question.followUp}
              value={answers[question.followUp.key]}
              onChange={(v) => setAnswers((a) => ({ ...a, [question.followUp!.key]: v }))}
            />
          </div>
        )}
      </div>

      {submitError && <p className="text-bordeaux text-sm mb-3">{submitError}</p>}

      <div className="flex justify-between gap-3 mt-2">
        <button
          type="button"
          onClick={goBack}
          disabled={step === 0}
          className="min-h-[44px] px-6 py-2.5 rounded-full border border-line text-sand text-sm tracking-wide hover:border-sand transition-colors disabled:opacity-30 disabled:hover:border-line"
        >
          Назад
        </button>
        <button
          type="button"
          onClick={goNext}
          disabled={submitting}
          className="min-h-[44px] inline-flex items-center gap-2 px-7 py-2.5 rounded-full bg-brass text-ink text-sm font-medium tracking-wide transition-colors hover:bg-[#caa162] disabled:opacity-50"
        >
          {step === total - 1 ? (submitting ? "Отправка…" : "Отправить") : "Далее"}
          {step !== total - 1 && <span aria-hidden>→</span>}
        </button>
      </div>
    </div>
  );
}
