"use client";

// Admin-side direct edit of a participant's primary goal (server/admin/actions.ts's
// updateGoalAsAdminAction). Same "toggle → inline compact form" shape as
// AdminEditParticipantForm.tsx (app/admin/groups/[groupId]) — the established pattern for an
// admin's own direct-edit controls, as opposed to GoalActions.tsx's participant-facing version
// (app/cycle), which requires a reason because that one is self-service without oversight.

import { useState, useTransition } from "react";
import { updateGoalAsAdminAction } from "../../../../../../server/admin/actions";
import { inputClassCompact } from "../../../../../_components/ui/Input";
import { Button } from "../../../../../_components/ui/Button";

const ERROR_LABELS: Record<string, string> = {
  invalid_text: "Формулировка не может быть пустой.",
  not_found: "Цель не найдена.",
  forbidden: "Нет доступа — обнови страницу и попробуй снова.",
  server_error: "Не удалось сохранить, попробуй ещё раз.",
};

type Props = {
  enrollmentId: string;
  goal: { text: string; targetDate: string | null; successCriteria: string | null };
};

export function AdminGoalEditor({ enrollmentId, goal }: Props) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-xs text-mute underline hover:text-sand transition-colors mt-2">
        Изменить цель
      </button>
    );
  }

  return (
    <form
      className="flex flex-col gap-2 mt-2"
      action={(formData) => {
        setError(null);
        const text = String(formData.get("text") ?? "");
        const targetDate = String(formData.get("targetDate") ?? "");
        const successCriteria = String(formData.get("successCriteria") ?? "");
        startTransition(async () => {
          const res = await updateGoalAsAdminAction(enrollmentId, text, targetDate, successCriteria);
          if (res.ok) setOpen(false);
          else setError(res.error);
        });
      }}
    >
      <textarea name="text" defaultValue={goal.text} rows={3} required className={`${inputClassCompact} w-full`} />
      <div className="flex flex-wrap gap-2 items-center">
        <input name="targetDate" type="date" defaultValue={goal.targetDate ?? ""} className={inputClassCompact} />
        <input
          name="successCriteria"
          type="text"
          defaultValue={goal.successCriteria ?? ""}
          placeholder="Подтверждение"
          className={inputClassCompact}
        />
        <Button type="submit" variant="utility" size="xs" disabled={pending}>
          {pending ? "…" : "Сохранить"}
        </Button>
        <button type="button" onClick={() => setOpen(false)} className="text-xs text-mute underline hover:text-sand transition-colors">
          Отмена
        </button>
      </div>
      {error && <p className="text-xs text-[#e0a08f]">{ERROR_LABELS[error] ?? error}</p>}
    </form>
  );
}
