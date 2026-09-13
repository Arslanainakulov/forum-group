"use client";

import { useState, useTransition } from "react";
import { updateOwnProfileAction, type UpdateProfileResult } from "../../server/account/actions";
import { inputClass, Label } from "../_components/ui/Input";
import { Button } from "../_components/ui/Button";

const ERROR_LABELS: Record<string, string> = {
  invalid_name: "Укажи имя.",
  invalid_company: "Укажи компанию.",
  forbidden: "Сессия истекла — войди заново.",
  server_error: "Не удалось сохранить, попробуй ещё раз.",
};

export function EditProfileForm({ initialFullName, initialCompany }: { initialFullName: string; initialCompany: string }) {
  const [result, setResult] = useState<UpdateProfileResult | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="flex flex-col gap-4"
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
        <Label htmlFor="edit-fullName">Полное имя</Label>
        <input id="edit-fullName" name="fullName" type="text" required defaultValue={initialFullName} className={inputClass} />
      </div>
      <div>
        <Label htmlFor="edit-company">Компания / проект</Label>
        <input id="edit-company" name="company" type="text" required defaultValue={initialCompany} className={inputClass} />
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" variant="outline" size="sm" disabled={pending}>
          {pending ? "Сохраняем…" : "Сохранить"}
        </Button>
        {result?.ok && <span className="text-xs text-brass step-enter">Сохранено</span>}
        {result && !result.ok && <span className="text-xs text-[#e0a08f] step-enter">{ERROR_LABELS[result.error] ?? result.error}</span>}
      </div>
    </form>
  );
}
