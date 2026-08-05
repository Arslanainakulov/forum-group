"use client";

import { useRef, useState, useTransition } from "react";
import { addParticipantAction, type AddParticipantResult } from "../../../../server/admin/actions";

const ERROR_LABELS: Record<string, string> = {
  invalid_name: "Укажите имя.",
  invalid_phone: "Некорректный номер телефона.",
  invalid_role: "Некорректная роль.",
  phone_taken: "Этот номер уже зарегистрирован.",
  forbidden: "Нет доступа.",
  server_error: "Не удалось сохранить, попробуйте ещё раз.",
};

export function AddParticipantForm({ groupId }: { groupId: string }) {
  const [result, setResult] = useState<{ fullName: string; res: AddParticipantResult } | null>(null);
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <div className="mt-3 pt-3 border-t border-line">
      <p className="text-[11px] uppercase tracking-wide text-mute mb-2">Добавить участника</p>
      <form
        ref={formRef}
        className="flex flex-wrap gap-2 items-center"
        action={(formData) => {
          const fullName = String(formData.get("fullName") ?? "");
          const phone = String(formData.get("phone") ?? "");
          const role = String(formData.get("role") ?? "participant") as "participant" | "facilitator";
          startTransition(async () => {
            const res = await addParticipantAction(groupId, fullName, phone, role);
            setResult({ fullName, res });
            if (res.ok) formRef.current?.reset();
          });
        }}
      >
        <input
          name="fullName"
          type="text"
          placeholder="Имя Фамилия"
          required
          className="px-2 py-1 rounded bg-ink border border-line text-xs text-sand"
        />
        <input
          name="phone"
          type="tel"
          placeholder="+7 701 000 00 00"
          required
          className="px-2 py-1 rounded bg-ink border border-line text-xs text-sand"
        />
        <select name="role" defaultValue="participant" className="px-2 py-1 rounded bg-ink border border-line text-xs text-sand">
          <option value="participant">Участник</option>
          <option value="facilitator">Фасилитатор</option>
        </select>
        <button type="submit" disabled={pending} className="px-3 py-1 rounded border border-line text-xs text-sand disabled:opacity-50">
          {pending ? "Добавляем…" : "Добавить"}
        </button>
      </form>
      {result?.res.ok && (
        <div className="mt-2 rounded border border-brass/40 bg-brass/10 px-3 py-2">
          <p className="text-[11px] text-mute mb-1">
            {result.fullName} добавлен(а). Пароль — показывается один раз, перешлите сейчас:
          </p>
          <p className="font-mono text-sm text-sand select-all">{result.res.password}</p>
        </div>
      )}
      {result && !result.res.ok && (
        <p className="text-xs text-bordeaux mt-1">{ERROR_LABELS[result.res.error] ?? result.res.error}</p>
      )}
    </div>
  );
}
