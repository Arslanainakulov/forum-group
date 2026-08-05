"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateOwnProfileAction } from "../../server/account/actions";

const ERROR_LABELS: Record<string, string> = {
  invalid_name: "Укажи имя.",
  invalid_company: "Укажи компанию.",
  terms_required: "Нужно согласиться с условиями использования, чтобы продолжить.",
  forbidden: "Сессия истекла — войди заново.",
  server_error: "Не удалось сохранить, попробуй ещё раз.",
};

const inputClass =
  "w-full px-4 py-3 rounded-lg bg-anthracite border border-line text-paper text-base " +
  "transition-colors focus:outline-none focus:border-brass focus:ring-1 focus:ring-brass/40";

export function OnboardingForm({ initialFullName, initialCompany }: { initialFullName: string; initialCompany: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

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
      {error && <p className="text-sm text-bordeaux mb-4">{ERROR_LABELS[error] ?? error}</p>}

      <label htmlFor="fullName" className="block font-mono text-[11px] tracking-[0.14em] uppercase text-mute mb-2">
        Полное имя
      </label>
      <input id="fullName" name="fullName" type="text" required defaultValue={initialFullName} className={`${inputClass} mb-5`} />

      <label htmlFor="company" className="block font-mono text-[11px] tracking-[0.14em] uppercase text-mute mb-2">
        Компания / проект
      </label>
      <input id="company" name="company" type="text" required defaultValue={initialCompany} className={`${inputClass} mb-6`} />

      <label className="flex items-start gap-3 text-sand text-sm mb-8">
        <input type="checkbox" name="acceptTerms" className="mt-1" required />
        <span>Согласен(на) с условиями использования</span>
      </label>

      <button
        type="submit"
        disabled={pending}
        className="w-full inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-brass text-ink text-[15px] font-medium tracking-wide transition-colors hover:bg-[#caa162] disabled:opacity-50"
      >
        {pending ? "Сохраняем…" : "Продолжить"}
      </button>
    </form>
  );
}
