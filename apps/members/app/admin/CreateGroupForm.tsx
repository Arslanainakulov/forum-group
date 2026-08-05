"use client";

import { useState, useTransition } from "react";
import { createGroupAction, type CreateGroupResult } from "../../server/admin/actions";

const ERROR_LABELS: Record<string, string> = {
  invalid_number: "Номер группы должен быть положительным числом.",
  invalid_name: "Укажите название группы.",
  number_taken: "Группа с таким номером уже существует.",
  forbidden: "Нет доступа.",
  server_error: "Не удалось создать, попробуйте ещё раз.",
};

export function CreateGroupForm() {
  const [result, setResult] = useState<CreateGroupResult | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <section className="mt-8 pt-6 border-t border-line">
      <h2 className="text-xs uppercase tracking-wide text-mute mb-3">Создать группу</h2>
      <form
        className="flex flex-wrap gap-2 items-center"
        action={(formData) => {
          const number = Number(formData.get("number"));
          const name = String(formData.get("name") ?? "");
          startTransition(async () => {
            const res = await createGroupAction(number, name);
            setResult(res);
          });
        }}
      >
        <input
          name="number"
          type="number"
          min={1}
          placeholder="№"
          required
          className="w-20 px-2 py-1 rounded bg-ink border border-line text-xs text-sand"
        />
        <input
          name="name"
          type="text"
          placeholder="Форум-группа №…"
          required
          className="px-2 py-1 rounded bg-ink border border-line text-xs text-sand"
        />
        <button type="submit" disabled={pending} className="px-3 py-1 rounded border border-line text-xs text-sand disabled:opacity-50">
          {pending ? "Создаём…" : "Создать"}
        </button>
      </form>
      {result && !result.ok && <p className="text-xs text-bordeaux mt-2">{ERROR_LABELS[result.error] ?? result.error}</p>}
      {result?.ok && <p className="text-xs text-sand mt-2">Группа создана — обновите страницу.</p>}
    </section>
  );
}
