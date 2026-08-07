"use client";

import { useState, useTransition } from "react";
import { resetParticipantPasswordAction, type IssuePasswordResult } from "../../../../server/admin/actions";
import { Button } from "../../../_components/ui/Button";

export function IssuePasswordButton({ membershipId, fullName }: { membershipId: string; fullName: string }) {
  const [result, setResult] = useState<IssuePasswordResult | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div>
      <Button
        type="button"
        variant="utility"
        size="xs"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const r = await resetParticipantPasswordAction(membershipId);
            setResult(r);
          })
        }
      >
        {pending ? "Выдаём…" : "Выдать пароль"}
      </Button>
      {result?.ok && (
        <div className="mt-2 rounded-lg border border-brass/40 bg-brass/10 px-3 py-2 step-enter">
          <p className="text-[11px] text-mute mb-1">
            Пароль для {fullName} — показывается один раз, перешлите сейчас:
          </p>
          <p className="font-mono text-sm text-sand select-all">{result.password}</p>
        </div>
      )}
      {result && !result.ok && (
        <p className="text-xs text-[#e0a08f] mt-1 step-enter">Не удалось выдать пароль ({result.error}).</p>
      )}
    </div>
  );
}
