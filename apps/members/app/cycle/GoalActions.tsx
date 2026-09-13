"use client";

// UI for the goal-change feature (server/goals/actions.ts, server/admin/actions.ts's
// reopenGoalsSubmissionAction). Three mutually-exclusive states, decided by the server
// component that renders this:
//   1. reopenedFormUrl set — an admin already granted a "major change" request; nothing to
//      decide here, just a way back into the form they need to finish.
//   2. mode === "editing" — the self-service minor-reword form.
//   3. idle — both entry points: "Уточнить формулировку" (opens #2) and either a request
//      button or a "waiting on admin" note, depending on initialPending.

import { useState, useTransition } from "react";
import { updateGoalMinorAction, requestGoalReviewAction } from "../../server/goals/actions";
import { inputClass, Label } from "../_components/ui/Input";
import { Button } from "../_components/ui/Button";

const ERROR_LABELS: Record<string, string> = {
  invalid_text: "Формулировка не может быть пустой.",
  reason_required: "Коротко объясни, почему меняешь формулировку — это увидит ведущий.",
  not_found: "Цель не найдена.",
  forbidden: "Сессия истекла — войди заново.",
  server_error: "Не удалось сохранить, попробуй ещё раз.",
};

type Props = {
  enrollmentId: string;
  goal: { text: string; targetDate: string | null; successCriteria: string | null };
  reopenedFormUrl: string | null;
  initialPending: boolean;
};

export function GoalActions({ enrollmentId, goal, reopenedFormUrl, initialPending }: Props) {
  const [mode, setMode] = useState<"idle" | "editing">("idle");
  const [pending, startTransition] = useTransition();
  const [reviewPending, setReviewPending] = useState(initialPending);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  if (reopenedFormUrl) {
    return (
      <div className="mt-3 pt-3 border-t border-line">
        <p className="text-xs text-brass mb-2">
          Администратор открыл анкету «Цель на цикл» заново — заверши её, чтобы обновить цель.
        </p>
        <Button href={reopenedFormUrl} size="sm">
          Продолжить анкету →
        </Button>
      </div>
    );
  }

  if (mode === "editing") {
    return (
      <form
        className="mt-3 pt-3 border-t border-line flex flex-col gap-3"
        action={(formData) => {
          setError(null);
          const text = String(formData.get("text") ?? "");
          const targetDate = String(formData.get("targetDate") ?? "");
          const successCriteria = String(formData.get("successCriteria") ?? "");
          const reason = String(formData.get("reason") ?? "");
          startTransition(async () => {
            const res = await updateGoalMinorAction(enrollmentId, text, targetDate, successCriteria, reason);
            if (res.ok) {
              setMode("idle");
              setSaved(true);
            } else {
              setError(res.error);
            }
          });
        }}
      >
        <div>
          <Label htmlFor="goal-text">Формулировка цели</Label>
          <textarea id="goal-text" name="text" defaultValue={goal.text} rows={3} required className={inputClass} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="goal-date">К какой дате</Label>
            <input id="goal-date" name="targetDate" type="date" defaultValue={goal.targetDate ?? ""} className={inputClass} />
          </div>
          <div>
            <Label htmlFor="goal-proof">Подтверждение</Label>
            <input id="goal-proof" name="successCriteria" type="text" defaultValue={goal.successCriteria ?? ""} className={inputClass} />
          </div>
        </div>
        <div>
          <Label htmlFor="goal-reason">Почему меняешь формулировку</Label>
          <textarea
            id="goal-reason"
            name="reason"
            rows={2}
            required
            placeholder="Коротко — увидит ведущий"
            className={inputClass}
          />
        </div>
        {error && <p className="text-xs text-[#e0a08f]">{ERROR_LABELS[error] ?? error}</p>}
        <div className="flex items-center gap-3">
          <Button type="submit" size="sm" disabled={pending}>
            {pending ? "Сохраняем…" : "Сохранить"}
          </Button>
          <button
            type="button"
            onClick={() => setMode("idle")}
            className="text-xs text-mute underline hover:text-sand transition-colors"
          >
            Отмена
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="mt-3 pt-3 border-t border-line flex items-center gap-4 flex-wrap">
      <button
        type="button"
        onClick={() => setMode("editing")}
        className="text-xs text-mute underline hover:text-sand transition-colors"
      >
        Уточнить формулировку
      </button>
      {reviewPending ? (
        <span className="text-xs text-brass step-enter">Запрос на пересмотр отправлен — ждёт решения администратора</span>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const res = await requestGoalReviewAction(enrollmentId);
              if (res.ok) setReviewPending(true);
            })
          }
          className="text-xs text-mute underline hover:text-sand transition-colors disabled:opacity-50"
        >
          Нужно кардинально изменить цель? Запросить у администратора
        </button>
      )}
      {saved && <span className="text-xs text-brass step-enter">Сохранено</span>}
    </div>
  );
}
