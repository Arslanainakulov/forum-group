"use client";

import { useState, useTransition } from "react";
import { updateOwnProfileAction, type UpdateProfileResult } from "../../server/account/actions";

const ERROR_LABELS: Record<string, string> = {
  invalid_name: "Укажи имя.",
  invalid_company: "Укажи компанию.",
  forbidden: "Сессия истекла — войди заново.",
  server_error: "Не удалось сохранить, попробуй ещё раз.",
};

const inputClass =
  "w-full px-3 py-2 rounded bg-ink border border-line text-paper text-sm " +
  "transition-colors focus:outline-none focus:border-brass focus:ring-1 focus:ring-brass/40";

export function EditProfileForm({ initialFullName, initialCompany }: { initialFullName: string; initialCompany: string }) {
  const [result, setResult] = useState<UpdateProfileResult | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="flex flex-col gap-3 max-w-[420px]"
      action={(formData) => {
        setResult(null);
        const fullName = String(formData.get("fullName") ?? "");
        const company = String(formData.get("company") ?? "");
        startTransition(async () => {
          // Terms are already accepted by the time this form is reachable (see the /onboarding
          // redirect in app/account/page.tsx) — this call never re-requires the checkbox.
          const res = await updateOwnProfileAction(fullName, company, true);
          setResult(res);
        });
      }}
    >
      <div>
        <label htmlFor="edit-fullName" className="block text-xs text-mute mb-1">
          Полное имя
        </label>
        <input id="edit-fullName" name="fullName" type="text" required defaultValue={initialFullName} className={inputClass} />
      </div>
      <div>
        <label htmlFor="edit-company" className="block text-xs text-mute mb-1">
          Компания / проект
        </label>
        <input id="edit-company" name="company" type="text" required defaultValue={initialCompany} className={inputClass} />
      </div>
      <button type="submit" disabled={pending} className="self-start px-3 py-1.5 rounded border border-line text-xs text-sand disabled:opacity-50">
        {pending ? "Сохраняем…" : "Сохранить"}
      </button>
      {result?.ok && <p className="text-xs text-sand">Сохранено.</p>}
      {result && !result.ok && <p className="text-xs text-bordeaux">{ERROR_LABELS[result.error] ?? result.error}</p>}
    </form>
  );
}
