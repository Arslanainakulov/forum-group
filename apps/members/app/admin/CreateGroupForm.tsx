"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createGroupAction, type CreateGroupResult } from "../../server/admin/actions";
import { inputClassCompact } from "../_components/ui/Input";
import { Button } from "../_components/ui/Button";

const ERROR_LABELS: Record<string, string> = {
  invalid_number: "Номер группы должен быть положительным числом.",
  invalid_name: "Укажите название группы.",
  number_taken: "Группа с таким номером уже существует.",
  forbidden: "Нет доступа.",
  server_error: "Не удалось создать, попробуйте ещё раз.",
};

export function CreateGroupForm({ organizationId }: { organizationId: string }) {
  const router = useRouter();
  const [result, setResult] = useState<CreateGroupResult | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <section className="mt-8 pt-6 border-t border-line">
      <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-mute mb-3">Создать группу</p>
      <form
        className="flex flex-wrap gap-2 items-center"
        action={(formData) => {
          const number = Number(formData.get("number"));
          const name = String(formData.get("name") ?? "");
          startTransition(async () => {
            const res = await createGroupAction(number, name, organizationId);
            setResult(res);
            if (res.ok) router.refresh();
          });
        }}
      >
        <input name="number" type="number" min={1} placeholder="№" required className={`w-20 ${inputClassCompact}`} />
        <input name="name" type="text" placeholder="Форум-группа №…" required className={inputClassCompact} />
        <Button type="submit" variant="utility" size="xs" disabled={pending}>
          {pending ? "Создаём…" : "Создать"}
        </Button>
      </form>
      {result && !result.ok && <p className="text-xs text-[#e0a08f] mt-2 step-enter">{ERROR_LABELS[result.error] ?? result.error}</p>}
      {result?.ok && <p className="text-xs text-brass mt-2 step-enter">Группа создана.</p>}
    </section>
  );
}
