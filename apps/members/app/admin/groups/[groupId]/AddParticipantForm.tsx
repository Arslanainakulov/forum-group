"use client";

import { useRef, useState, useTransition } from "react";
import { addParticipantAction, type AddParticipantResult } from "../../../../server/admin/actions";
import { inputClassCompact } from "../../../_components/ui/Input";
import { Button } from "../../../_components/ui/Button";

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
      <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-mute mb-2">Добавить участника</p>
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
        <input name="fullName" type="text" placeholder="Имя Фамилия" required className={inputClassCompact} />
        <input name="phone" type="tel" placeholder="+7 701 000 00 00" required className={inputClassCompact} />
        <select name="role" defaultValue="participant" className={inputClassCompact}>
          <option value="participant">Участник</option>
          <option value="facilitator">Фасилитатор</option>
        </select>
        <Button type="submit" variant="utility" size="xs" disabled={pending}>
          {pending ? "Добавляем…" : "Добавить"}
        </Button>
      </form>
      {result?.res.ok && (
        <div className="mt-2 rounded-lg border border-brass/40 bg-brass/10 px-3 py-2 step-enter">
          <p className="text-[11px] text-mute mb-1">
            {result.fullName} добавлен(а). Пароль — показывается один раз, перешлите сейчас:
          </p>
          <p className="font-mono text-sm text-sand select-all">{result.res.password}</p>
        </div>
      )}
      {result && !result.res.ok && (
        <p className="text-xs text-[#e0a08f] mt-1 step-enter">{ERROR_LABELS[result.res.error] ?? result.res.error}</p>
      )}
    </div>
  );
}
