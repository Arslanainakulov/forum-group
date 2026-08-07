"use client";

import { useState, useTransition } from "react";
import { adminUpdateParticipantAction, type UpdateProfileResult } from "../../../../server/account/actions";
import { inputClassCompact } from "../../../_components/ui/Input";
import { Button } from "../../../_components/ui/Button";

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
      <button type="button" onClick={() => setOpen(true)} className="text-xs text-mute underline hover:text-sand transition-colors">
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
      <input name="fullName" defaultValue={fullName} className={inputClassCompact} />
      <input name="company" defaultValue={company} placeholder="Компания" className={inputClassCompact} />
      <Button type="submit" variant="utility" size="xs" disabled={pending}>
        {pending ? "…" : "Сохранить"}
      </Button>
      <button type="button" onClick={() => setOpen(false)} className="text-xs text-mute underline hover:text-sand transition-colors">
        Отмена
      </button>
      {result && !result.ok && <p className="text-xs text-[#e0a08f] w-full step-enter">{result.error}</p>}
    </form>
  );
}
