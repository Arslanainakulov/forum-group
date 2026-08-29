"use client";

import { useRef, useState } from "react";
import { saveAnswerAction, submitFormAction } from "../../../../server/forms/actions";
import { isAnswerEmpty, isEffectivelyRequired } from "../../../../server/forms/validation";
import { shouldShowQuestion } from "../../../../server/forms/visibility";
import { FieldRenderer } from "./QuizFields";
import type { ClientFormQuestion, CommitmentOption, MetricOption } from "./types";

// Debounce window per 06-architecture.md "Автосохранение" (700-1000ms).
const AUTOSAVE_DEBOUNCE_MS = 800;

type SaveState = "idle" | "saving" | "saved" | "error";

const COMMITMENT_STATUS_PCT: Record<string, number> = {
  "выполнено": 100,
  "выполнено частично": 50,
  "не выполнено": 0,
};

function keyToId(questions: ClientFormQuestion[], key: string): string | undefined {
  return questions.find((q) => q.key === key)?.id;
}

/** The post-submit screen for post_meeting and weekly — every other form type keeps the
 * generic "Отправлено" screen further down. Both of these come straight from the boss's
 * 2026-08-18 redesign spec, which gives each of these two forms its own specific final
 * screen instead of the one generic message every form used before. */
function CustomSubmittedScreen({
  formType,
  questions,
  answers,
  commitmentOptions,
}: {
  formType: string;
  questions: ClientFormQuestion[];
  answers: Record<string, unknown>;
  commitmentOptions: CommitmentOption[];
}) {
  if (formType === "post_meeting") {
    return (
      <>
        <p className="font-serif text-2xl mb-2 text-brass">Зафиксировано</p>
        <p className="text-sand text-sm mb-7">Это твои обязательства перед собой и группой до следующей встречи.</p>
      </>
    );
  }

  // formType === "weekly": a short personal recap built from the same answers just
  // submitted — nothing here is refetched, it's all already in local state.
  const goalPct = answers[keyToId(questions, "goal_progress_pct") ?? ""] as number | undefined;
  const weeklyProgress = answers[keyToId(questions, "weekly_progress") ?? ""] as number | undefined;
  const energy = answers[keyToId(questions, "energy_level") ?? ""] as number | undefined;
  const attentionZone = answers[keyToId(questions, "attention_zone") ?? ""] as string | undefined;
  const groupRequest = answers[keyToId(questions, "group_request_sentence") ?? ""] as string | undefined;
  const statusByCommitment = (answers[keyToId(questions, "last_commitments") ?? ""] as Record<string, string> | undefined) ?? {};
  const statuses = commitmentOptions.map((c) => statusByCommitment[c.id]).filter((s): s is string => Boolean(s));
  const commitmentPct =
    statuses.length > 0
      ? Math.round(statuses.reduce((sum, s) => sum + (COMMITMENT_STATUS_PCT[s] ?? 0), 0) / statuses.length)
      : null;

  return (
    <>
      <p className="font-serif text-2xl mb-5 text-brass">Отчёт отправлен</p>
      <div className="text-left inline-block text-sand text-sm leading-relaxed mb-7">
        {typeof goalPct === "number" && <p>Цель: {goalPct}%</p>}
        {typeof weeklyProgress === "number" && <p>Вклад недели: {weeklyProgress}/10</p>}
        {commitmentPct !== null && <p>Исполнение обязательств: {commitmentPct}%</p>}
        {typeof energy === "number" && <p>Энергия: {energy}/10</p>}
        {attentionZone && <p>Зона внимания: {attentionZone}</p>}
        {groupRequest && <p>Запрос: {groupRequest}</p>}
      </div>
    </>
  );
}

export function QuizRunner({
  submissionId,
  formName,
  formType,
  questions,
  initialAnswers,
  initialRevisions,
  initialStep,
  commitmentOptions,
  metricOptions,
}: {
  submissionId: string;
  formName: string;
  formType: string;
  questions: ClientFormQuestion[];
  initialAnswers: Record<string, unknown>;
  initialRevisions: Record<string, number>;
  initialStep: number;
  commitmentOptions: CommitmentOption[];
  metricOptions: MetricOption[];
}) {
  const [answers, setAnswers] = useState<Record<string, unknown>>(initialAnswers);

  function answersByKey(currentAnswers: Record<string, unknown>): Record<string, unknown> {
    const map: Record<string, unknown> = {};
    for (const qq of questions) map[qq.key] = currentAnswers[qq.id];
    return map;
  }

  function isVisible(index: number, currentAnswers: Record<string, unknown>): boolean {
    return shouldShowQuestion(questions[index]?.config, answersByKey(currentAnswers));
  }

  // A resumed step can itself be hidden by now (e.g. the participant answered "нет" to
  // "нужно ли менять цель", saved, and came back later) — skip forward from it once on load.
  function firstVisibleFrom(index: number, currentAnswers: Record<string, unknown>): number {
    let i = Math.min(Math.max(index, 0), questions.length - 1);
    while (i < questions.length - 1 && !isVisible(i, currentAnswers)) i++;
    return i;
  }

  const [step, setStep] = useState(() => firstVisibleFrom(initialStep, initialAnswers));
  const [revisions, setRevisions] = useState<Record<string, number>>(initialRevisions);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitErrors, setSubmitErrors] = useState<string[] | null>(null);
  const [submitNetworkError, setSubmitNetworkError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  if (questions.length === 0) {
    return <p className="text-sand text-sm">В этой анкете нет вопросов для заполнения.</p>;
  }

  if (submitted) {
    const hasCustomScreen = formType === "post_meeting" || formType === "weekly";
    return (
      <div className="step-enter text-center py-6">
        <div className="w-12 h-12 rounded-full border border-brass/40 bg-brass/10 flex items-center justify-center mx-auto mb-5 text-brass">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M4 10.5L8 14.5L16 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        {hasCustomScreen ? (
          <CustomSubmittedScreen formType={formType} questions={questions} answers={answers} commitmentOptions={commitmentOptions} />
        ) : (
          <>
            <p className="font-serif text-2xl mb-2 text-brass">Отправлено</p>
            <p className="text-sand text-sm mb-7">Анкета «{formName}» отправлена.</p>
          </>
        )}
        <a href="/cycle" className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brass text-ink text-sm font-medium tracking-wide transition-colors hover:bg-[#caa162]">
          {hasCustomScreen ? "Вернуться в мой цикл" : "К моему циклу"} <span aria-hidden>→</span>
        </a>
      </div>
    );
  }

  const q = questions[step];
  const qRequired = isEffectivelyRequired(q, {
    hasCommitments: commitmentOptions.length > 0,
    hasMetrics: metricOptions.length > 0,
  });

  async function save(questionId: string, value: unknown, atStep: number): Promise<boolean> {
    setSaveState("saving");
    try {
      const result = await saveAnswerAction({
        submissionId,
        questionId,
        value,
        clientRevision: revisions[questionId] ?? 0,
        step: atStep,
      });
      if (result.ok) {
        setRevisions((r) => ({ ...r, [questionId]: result.revision }));
        setSaveState("saved");
        return true;
      }
      // Never claim "Saved" on a network/server error — show it plainly instead.
      setSaveState("error");
      return false;
    } catch {
      setSaveState("error");
      return false;
    }
  }

  function handleChange(value: unknown) {
    setAnswers((a) => ({ ...a, [q.id]: value }));
    setValidationError(null);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      save(q.id, value, step);
    }, AUTOSAVE_DEBOUNCE_MS);
  }

  async function goNext() {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    await save(q.id, answers[q.id], step);

    if (qRequired && isAnswerEmpty(answers[q.id], q.type)) {
      setValidationError("Это обязательный вопрос — заполните перед тем как продолжить.");
      return;
    }
    setValidationError(null);

    // Skip forward over any question a prior answer has made not applicable — e.g. "нужно
    // ли менять цель? — нет" hides the follow-up "новая формулировка и причина" entirely.
    let nextStep = step + 1;
    while (nextStep < questions.length && !isVisible(nextStep, answers)) nextStep++;

    if (nextStep >= questions.length) {
      await handleSubmit();
    } else {
      setStep(nextStep);
    }
  }

  function goBack() {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    save(q.id, answers[q.id], step);
    setValidationError(null);
    setSubmitErrors(null);

    let prevStep = step - 1;
    while (prevStep > 0 && !isVisible(prevStep, answers)) prevStep--;
    setStep(Math.max(0, prevStep));
  }

  async function handleSubmit() {
    setSubmitting(true);
    setSubmitErrors(null);
    setSubmitNetworkError(null);
    try {
      const result = await submitFormAction(submissionId);
      if (result.ok) {
        setSubmitted(true);
      } else {
        setSubmitErrors(result.errors);
        const idx = questions.findIndex((qq) => qq.key === result.errors[0]);
        if (idx >= 0) setStep(idx);
      }
    } catch {
      // A thrown network/server error here previously left the button just resetting to
      // "Отправить" with zero explanation — no different from nothing having happened, so a
      // participant would have no reason to suspect it hadn't gone through. Same recovery as the
      // autosave error: it's safe to just try again, nothing was lost.
      setSubmitNetworkError("Ошибка отправки — проверьте связь и попробуйте снова");
    } finally {
      setSubmitting(false);
    }
  }

  const progressPct = Math.round(((step + 1) / questions.length) * 100);

  return (
    <div>
      <div className="mb-8">
        <div className="flex justify-between font-mono text-[11px] tracking-wide text-mute mb-2 tabular-nums">
          <span>Вопрос {step + 1} из {questions.length}</span>
          <span>{progressPct}%</span>
        </div>
        <div className="h-[3px] bg-line rounded-full overflow-hidden">
          <div
            className="h-full bg-brass rounded-full transition-[width] duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div key={q.id} className="step-enter">
        {typeof q.config.section === "string" && (
          <p className="font-mono text-[11px] tracking-[0.2em] uppercase text-brass mb-3">{q.config.section}</p>
        )}
        <p className="font-serif text-[22px] sm:text-[26px] leading-snug mb-2" style={{ textWrap: "balance" }}>
          {q.text}
          {qRequired && <span className="text-brass"> *</span>}
        </p>
        {(typeof q.config.helpText === "string" || typeof q.config.example === "string") && (
          <div className="mb-6">
            {typeof q.config.helpText === "string" && <p className="text-sm text-mute leading-relaxed">{q.config.helpText}</p>}
            {/* config.example existed on some questions (group_request_sentence) before this —
                declared but never actually rendered anywhere, a pre-existing gap. The new
                post_meeting form's spec explicitly asks for "пример мелким текстом" under two
                of its questions, which is what surfaced it — wiring it up here fixes it
                everywhere it's set, not just the two new questions that prompted the fix. */}
            {typeof q.config.example === "string" && (
              <p className="text-xs text-mute/70 mt-1 leading-relaxed italic">Например: {q.config.example}</p>
            )}
          </div>
        )}

        <div className="mb-6">
          <FieldRenderer
            question={q}
            value={answers[q.id]}
            onChange={handleChange}
            commitmentOptions={commitmentOptions}
            metricOptions={metricOptions}
          />
        </div>
      </div>

      {validationError && <p className="text-bordeaux text-sm mb-3">{validationError}</p>}
      {submitErrors && (
        <p className="text-bordeaux text-sm mb-3">
          Не заполнены обязательные вопросы: {submitErrors.join(", ")}
        </p>
      )}
      {submitNetworkError && <p className="text-bordeaux text-sm mb-3">{submitNetworkError}</p>}

      <div className="flex items-center gap-2 text-xs text-mute mb-5 h-4" role="status">
        {saveState === "saving" && (
          <>
            <span className="w-1.5 h-1.5 rounded-full bg-mute animate-pulse" />
            Сохраняется…
          </>
        )}
        {saveState === "saved" && (
          <>
            <span className="w-1.5 h-1.5 rounded-full bg-brass" />
            Сохранено
          </>
        )}
        {saveState === "error" && (
          <>
            <span className="w-1.5 h-1.5 rounded-full bg-bordeaux" />
            <span className="text-bordeaux">Ошибка сохранения — проверьте связь и попробуйте снова</span>
          </>
        )}
      </div>

      <div className="flex justify-between gap-3">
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
          {step === questions.length - 1 ? (submitting ? "Отправка…" : "Отправить") : "Далее"}
          {step !== questions.length - 1 && <span aria-hidden>→</span>}
        </button>
      </div>
    </div>
  );
}
