"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateOwnProfileAction } from "../../server/account/actions";
import { inputClassOnPage, Label } from "../_components/ui/Input";
import { Button } from "../_components/ui/Button";

const ERROR_LABELS: Record<string, string> = {
  invalid_name: "Укажи имя.",
  invalid_company: "Укажи компанию.",
  terms_required: "Нужно согласиться с условиями использования, чтобы продолжить.",
  forbidden: "Сессия истекла — войди заново.",
  server_error: "Не удалось сохранить, попробуй ещё раз.",
};

export function OnboardingForm({ initialFullName, initialCompany }: { initialFullName: string; initialCompany: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [accepted, setAccepted] = useState(false);

  return (
    <form
      action={(formData) => {
        setError(null);
        const fullName = String(formData.get("fullName") ?? "");
        const company = String(formData.get("company") ?? "");
        const acceptTerms = formData.get("acceptTerms") === "on";
        startTransition(async () => {
          const result = await updateOwnProfileAction(fullName, company, acceptTerms);
          if (result.ok) {
            router.push("/account");
            router.refresh();
          } else {
            setError(result.error);
          }
        });
      }}
    >
      {error && <p className="text-sm text-bordeaux mb-4 step-enter">{ERROR_LABELS[error] ?? error}</p>}

      <Label htmlFor="fullName">Полное имя</Label>
      <input id="fullName" name="fullName" type="text" required defaultValue={initialFullName} className={`${inputClassOnPage} mb-5`} />

      <Label htmlFor="company">Компания / проект</Label>
      <input id="company" name="company" type="text" required defaultValue={initialCompany} className={`${inputClassOnPage} mb-6`} />

      {/* Same styled-checkbox pattern as QuizFields' multi_choice: a real checkbox for form
          submission (sr-only, not display:none, so it stays keyboard/AT accessible), plus a
          visible box that shows a checkmark. Was a bare native checkbox before — the one
          unstyled control on an otherwise fully brand-styled page. */}
      <label className="flex items-start gap-3 text-sand text-sm mb-8 cursor-pointer">
        <span
          className={`flex-none mt-0.5 w-4 h-4 rounded border flex items-center justify-center transition-colors ${
            accepted ? "border-brass bg-brass" : "border-mute"
          }`}
        >
          {accepted && (
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden>
              <path d="M1.5 5L4 7.5L8.5 2" stroke="#14110D" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </span>
        <input
          type="checkbox"
          name="acceptTerms"
          checked={accepted}
          onChange={(e) => setAccepted(e.target.checked)}
          className="sr-only"
          required
        />
        <span>Согласен(на) с условиями использования</span>
      </label>

      <Button type="submit" size="md" className="w-full" disabled={pending}>
        {pending ? "Сохраняем…" : "Продолжить"}
      </Button>
    </form>
  );
}
