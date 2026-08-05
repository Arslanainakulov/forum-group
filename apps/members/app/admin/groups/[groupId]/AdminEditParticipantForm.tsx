"use client";

import { useState, useTransition } from "react";
import { adminUpdateParticipantAction, type UpdateProfileResult } from "../../../../server/account/actions";

export function AdminEditParticipantForm({
  membershipId,
  fullName,
  company,
}: {
  membershipId: string;
  fullName: string;
  company: string;
}) {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<UpdateProfileResult | null>(null);
  const [pending, startTransition] = useTransition();

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-xs text-mute underline">
        Изменить имя/компанию
      </button>
    );
  }

  return (
    <form
      className="flex flex-wrap gap-2 items-center mt-1"
      action={(formData) => {
        const newFullName = String(formData.get("fullName") ?? "");
        const newCompany = String(formData.get("company") ?? "");
        startTransition(async () => {
          const res = await adminUpdateParticipantAction(membershipId, newFullName, newCompany);
          setResult(res);
          if (res.ok) setOpen(false);
        });
      }}
    >
      <input name="fullName" defaultValue={fullName} className="px-2 py-1 rounded bg-ink border border-line text-xs text-sand" />
      <input name="company" defaultValue={company} placeholder="Компания" className="px-2 py-1 rounded bg-ink border border-line text-xs text-sand" />
      <button type="submit" disabled={pending} className="px-2 py-1 rounded border border-line text-xs text-sand disabled:opacity-50">
        {pending ? "…" : "Сохранить"}
      </button>
      <button type="button" onClick={() => setOpen(false)} className="text-xs text-mute underline">
        Отмена
      </button>
      {result && !result.ok && <p className="text-xs text-bordeaux w-full">{result.error}</p>}
    </form>
  );
}
