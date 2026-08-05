"use client";

import { useState, useTransition } from "react";
import { resetParticipantPasswordAction, type IssuePasswordResult } from "../../../../server/admin/actions";

export function IssuePasswordButton({ membershipId, fullName }: { membershipId: string; fullName: string }) {
  const [result, setResult] = useState<IssuePasswordResult | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const r = await resetParticipantPasswordAction(membershipId);
            setResult(r);
          })
        }
        className="px-2 py-1 rounded border border-line text-xs text-sand disabled:opacity-50"
      >
        {pending ? "Выдаём…" : "Выдать пароль"}
      </button>
      {result?.ok && (
        <div className="mt-2 rounded border border-brass/40 bg-brass/10 px-3 py-2">
          <p className="text-[11px] text-mute mb-1">
            Пароль для {fullName} — показывается один раз, перешлите сейчас:
          </p>
          <p className="font-mono text-sm text-sand select-all">{result.password}</p>
        </div>
      )}
      {result && !result.ok && (
        <p className="text-xs text-bordeaux mt-1">Не удалось выдать пароль ({result.error}).</p>
      )}
    </div>
  );
}
