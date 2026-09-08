"use client";
import { useState } from "react";
import { createAction, sendAction } from "./actions";
export function CreateForm({ organizationId }: { organizationId: string }) {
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
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2 className="text-xl">Новый договор</h2>
      <input type="hidden" name="organizationId" value={organizationId} />
      {(
        [
          ["title", "Название"],
          ["number", "Номер договора"],
          ["clientName", "ФИО / название клиента"],
          ["phone", "Телефон (+77012345678)"],
          ["amount", "Сумма, ₸"],
        ] as const
      ).map(([name, label]) => (
        <label key={name}>
          {label}
          <input
            className="block w-full bg-ink border border-line p-2"
            name={name}
            required
            maxLength={name === "clientName" ? 300 : 200}
          />
        </label>
      ))}
      <label>
        Текст договора
        <textarea name="text" className="block w-full bg-ink border border-line p-2" rows={6} />
      </label>
      <label>
        Или PDF, до 1 МБ
        <input type="file" name="pdf" accept="application/pdf" className="block" />
      </label>
      <button disabled={busy} className="border border-brass p-3">
        {busy ? "Сохранение…" : "Создать черновик"}
      </button>
      <p role="status">{message}</p>
    </form>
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
        Зафиксировать версию и получить ссылку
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
