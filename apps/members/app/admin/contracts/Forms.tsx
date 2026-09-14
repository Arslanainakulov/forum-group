"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createAction, sendAction, uploadTemplateAction } from "./actions";
type GroupOption = { id: string; number: number; name: string; status: string };
type TemplateOption = { type: string; version: number; name: string };
export function CreateForm({ organizationId, group }: { organizationId: string; group: GroupOption }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="grid gap-3 border border-line rounded-xl p-5"
      action={async (form) => {
        setBusy(true);
        try {
          const r = await createAction(form);
          setMessage(r.error ?? "Черновик создан");
          if (r.ok) router.refresh();
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2 className="text-xl">Новый договор</h2>
      <input type="hidden" name="organizationId" value={organizationId} />
      <input type="hidden" name="groupId" value={group.id} />
      <p className="text-sm text-sand">
        Группа №{group.number} — {group.name}. Номер будет присвоен автоматически: {group.number}-…
      </p>
      <label>
        Вид договора
        <select name="type" className="block w-full bg-ink border border-line p-2" defaultValue="participant">
          <option value="participant">Договор участника</option>
          <option value="addendum">Дополнительное соглашение</option>
          <option value="other">Другой договор</option>
        </select>
      </label>
      {(
        [
          ["clientName", "ФИО / название клиента"],
          ["iin", "ИИН / БИН (12 цифр)"],
          ["phone", "Телефон (+77012345678)"],
          ["email", "E-mail"],
          ["address", "Адрес"],
          ["amount", "Сумма, ₸"],
        ] as const
      ).map(([name, label]) => (
        <label key={name}>
          {label}
          <input
            className="block w-full bg-ink border border-line p-2"
            name={name}
            required={name !== "email" && name !== "address"}
            type={name === "email" ? "email" : "text"}
            inputMode={name === "iin" ? "numeric" : name === "amount" ? "decimal" : undefined}
            pattern={name === "iin" ? "[0-9]{12}" : undefined}
            maxLength={name === "iin" ? 12 : name === "clientName" ? 300 : 200}
          />
        </label>
      ))}
      <p className="text-xs text-sand">Сумму можно указать с пробелами и запятой, например 1 000 000,50.</p>
      <button disabled={busy} className="border border-brass p-3">
        {busy ? "Сохранение…" : "Создать черновик"}
      </button>
      <p role="status">{message}</p>
    </form>
  );
}
export function TemplateForm({ organizationId, templates }: { organizationId: string; templates: TemplateOption[] }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <details className="border border-line rounded-xl p-4">
      <summary className="cursor-pointer">Шаблоны договоров</summary>
      <div className="grid gap-1 pt-3 text-sm text-sand">
        {templates.length === 0 ? (
          <p>Шаблоны ещё не загружены.</p>
        ) : (
          templates.map((template) => (
            <p key={`${template.type}-${template.version}`}>
              {template.type === "participant"
                ? "Договор участника"
                : template.type === "addendum"
                  ? "Дополнительное соглашение"
                  : "Другой договор"}
              : версия {template.version}, файл «{template.name}»
            </p>
          ))
        )}
      </div>
      <form
        className="grid gap-3 pt-4"
        action={async (form) => {
          setBusy(true);
          try {
            const result = await uploadTemplateAction(form);
            setMessage(result.error ?? `Шаблон загружен, версия ${result.version}`);
            if (result.ok) router.refresh();
          } finally {
            setBusy(false);
          }
        }}
      >
        <input type="hidden" name="organizationId" value={organizationId} />
        <label>
          Вид договора
          <select name="type" className="block w-full bg-ink border border-line p-2" defaultValue="participant">
            <option value="participant">Договор участника</option>
            <option value="addendum">Дополнительное соглашение</option>
            <option value="other">Другой договор</option>
          </select>
        </label>
        <label>
          PDF-шаблон, до 5 МБ
          <input type="file" name="template" accept="application/pdf" required className="block" />
        </label>
        <button disabled={busy} className="border border-brass p-3">
          {busy ? "Загрузка…" : "Загрузить новую версию шаблона"}
        </button>
        <p role="status">{message}</p>
      </form>
    </details>
  );
}
export function SendButton({ id, status }: { id: string; status: string }) {
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (status !== "draft" && !link) return null;
  return (
    <div>
      <button
        className="underline"
        disabled={busy || !!link}
        onClick={async () => {
          setBusy(true);
          try {
            const r = await sendAction(id);
            if (r.error) setError(r.error);
            else if (r.token) setLink(r.url ?? `/contracts/${r.token}`);
          } finally {
            setBusy(false);
          }
        }}
      >
        Зафиксировать договор и получить ссылку
      </button>
      {link && (
        <p className="break-all">
          Сохраните ссылку:{" "}
          <a href={link} target="_blank" rel="noreferrer">
            {link}
          </a>
        </p>
      )}
      <p role="status">{error}</p>
    </div>
  );
}
