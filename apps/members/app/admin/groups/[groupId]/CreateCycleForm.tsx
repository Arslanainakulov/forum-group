"use client";

import { useState, useTransition } from "react";
import { createCycleAction, type CreateCycleResult } from "../../../../server/admin/actions";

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
    <section className="mb-8 rounded border border-line bg-anthracite p-4">
      <h2 className="text-xs uppercase tracking-wide text-mute mb-3">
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
        <input
          name="number"
          type="number"
          min={1}
          placeholder="№ цикла"
          required
          className="w-24 px-2 py-1 rounded bg-ink border border-line text-xs text-sand"
        />
        <input name="startOn" type="date" required className="px-2 py-1 rounded bg-ink border border-line text-xs text-sand" />
        <button type="submit" disabled={pending} className="px-3 py-1 rounded border border-line text-xs text-sand disabled:opacity-50">
          {pending ? "Создаём…" : "Создать цикл (12 встреч по неделям, 17:00 Алматы)"}
        </button>
      </form>
      {result && !result.ok && <p className="text-xs text-bordeaux mt-2">{ERROR_LABELS[result.error] ?? result.error}</p>}
      {result?.ok && <p className="text-xs text-sand mt-2">Цикл создан. Обновите страницу, чтобы увидеть его анкеты.</p>}
    </section>
  );
}
