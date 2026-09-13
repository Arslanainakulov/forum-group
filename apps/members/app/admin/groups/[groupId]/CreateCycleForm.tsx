"use client";

import { useState, useTransition } from "react";
import { createCycleAction, type CreateCycleResult } from "../../../../server/admin/actions";
import { inputClassCompact } from "../../../_components/ui/Input";
import { Button } from "../../../_components/ui/Button";

const ERROR_LABELS: Record<string, string> = {
  invalid_number: "Некорректный номер цикла.",
  invalid_date: "Некорректная дата начала.",
  active_cycle_exists: "В группе уже есть активный цикл.",
  number_taken: "Цикл с таким номером уже существует.",
  forbidden: "Нет доступа.",
  server_error: "Не удалось создать, попробуйте ещё раз.",
};

export function CreateCycleForm({ groupId }: { groupId: string }) {
  const [result, setResult] = useState<CreateCycleResult | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <section className="mb-8 rounded-xl border border-line bg-anthracite p-4">
      <h2 className="font-mono text-[11px] tracking-[0.14em] uppercase text-mute mb-3">
        В группе ещё нет активного цикла — создать его
      </h2>
      <form
        className="flex flex-wrap gap-2 items-center"
        action={(formData) => {
          const number = Number(formData.get("number"));
          const startOn = String(formData.get("startOn") ?? "");
          startTransition(async () => {
            const res = await createCycleAction(groupId, number, startOn);
            setResult(res);
          });
        }}
      >
        <input name="number" type="number" min={1} placeholder="№ цикла" required className={`w-24 ${inputClassCompact}`} />
        <input name="startOn" type="date" required className={inputClassCompact} />
        <Button type="submit" variant="utility" size="xs" disabled={pending}>
          {pending ? "Создаём…" : "Создать цикл (12 встреч по неделям, 17:00 Алматы)"}
        </Button>
      </form>
      {result && !result.ok && <p className="text-xs text-[#e0a08f] mt-2 step-enter">{ERROR_LABELS[result.error] ?? result.error}</p>}
      {result?.ok && <p className="text-xs text-brass mt-2 step-enter">Цикл создан. Обновите страницу, чтобы увидеть его анкеты.</p>}
    </section>
  );
}
