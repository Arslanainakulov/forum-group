"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createAction, sendAction, uploadTemplateAction } from "./actions";
type GroupOption = { id: string; number: number; name: string; status: string };
type TemplateOption = { type: string; version: number; name: string };
export function CreateForm({ organizationId, group }: { organizationId: string; group: GroupOption }) {
  const inFlight = useRef(false);
  const creationKey = useRef("");
  const [message, setMessage] = useState("");
  const [phase, setPhase] = useState<"idle" | "creating" | "created">("idle");
  const busy = phase !== "idle";
  return (
    <>
      {busy && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/90 p-6" role="status" aria-live="assertive">
          <div className="w-full max-w-sm rounded-2xl border border-brass bg-ink p-7 text-center shadow-2xl">
            {phase === "creating" ? (
              <span className="mx-auto mb-5 block h-12 w-12 animate-spin rounded-full border-4 border-line border-t-brass" aria-hidden="true" />
            ) : (
              <span className="mx-auto mb-5 grid h-12 w-12 place-items-center rounded-full bg-brass text-2xl text-ink" aria-hidden="true">✓</span>
            )}
            <h2 className="text-2xl">{phase === "creating" ? "Создаём договор…" : "Договор создан"}</h2>
            <p className="mt-3 text-sm text-sand">
              {phase === "creating"
                ? "Формируем PDF. Не закрывайте страницу и не нажимайте кнопку повторно."
                : "Открываем страницу созданного договора…"}
            </p>
          </div>
        </div>
      )}
      <form
        className="grid gap-3 border border-line rounded-xl p-5"
        noValidate
        aria-busy={busy}
        onSubmit={async (event) => {
          event.preventDefault();
          const formElement = event.currentTarget;
          if (inFlight.current) return;
          inFlight.current = true;
          setPhase("creating");
          setMessage("");
          try {
            if (!creationKey.current) creationKey.current = crypto.randomUUID();
            const form = new FormData(formElement);
            form.set("creationKey", creationKey.current);
            const r = await createAction(form);
            if (r.ok && r.id) {
              setPhase("created");
              const target = `/admin/contracts/${r.id}?org=${encodeURIComponent(organizationId)}&created=1`;
              window.setTimeout(() => window.location.assign(target), 450);
              return;
            }
            setMessage(r.error ?? "Не удалось создать договор. Попробуйте ещё раз.");
          } catch {
            setMessage("Не удалось связаться с сервером. Проверьте подключение и попробуйте ещё раз.");
          }
          inFlight.current = false;
          setPhase("idle");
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
          ["phone", "Телефон"],
          ["email", "E-mail"],
          ["address", "Адрес"],
          ["amount", "Сумма, ₸"],
        ] as const
      ).map(([name, label]) => (
        <label key={name}>
          {label}
          <input
            className="contract-field block w-full bg-ink border border-line p-2"
            name={name}
            required={name !== "email" && name !== "address"}
            type={name === "phone" ? "tel" : "text"}
            autoComplete={name === "clientName" ? "name" : name === "phone" ? "tel" : name === "email" ? "email" : name === "address" ? "street-address" : "off"}
            inputMode={name === "iin" ? "numeric" : name === "amount" ? "decimal" : name === "phone" ? "tel" : undefined}
            maxLength={name === "iin" ? 12 : name === "clientName" ? 300 : 200}
          />
        </label>
      ))}
      <p className="text-xs text-sand">Номер телефона можно указать как 701…, +7701… или 8701…. Сумму вводите как удобно — например 1500000.</p>
      <button disabled={busy} className="border border-brass p-3 disabled:cursor-wait disabled:opacity-60">
        {busy ? "Создаём договор…" : "Создать договор"}
      </button>
      {message && <p role="alert" className="rounded-lg border border-red-500/60 p-3 text-red-300">{message}</p>}
      </form>
    </>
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
export function SendButton({ id, status, prominent = false }: { id: string; status: string; prominent?: boolean }) {
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (status !== "draft" && !link) return null;
  return (
    <div>
      <button
        type="button"
        className={prominent ? "w-full rounded-xl border border-brass px-5 py-4 text-brass disabled:opacity-60" : "underline"}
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
        {busy ? "Фиксируем версию и создаём ссылку…" : "Зафиксировать договор и получить ссылку"}
      </button>
      {link && (
        <div className="mt-4 rounded-xl border border-brass p-4">
          <p className="font-medium text-brass">Ссылка готова</p>
          <a className="mt-2 block break-all underline" href={link} target="_blank" rel="noreferrer">{link}</a>
          <button
            type="button"
            className="mt-3 border border-line px-4 py-2"
            onClick={() => void navigator.clipboard.writeText(new URL(link, window.location.origin).toString())}
          >
            Скопировать ссылку
          </button>
        </div>
      )}
      <p role="status">{error}</p>
    </div>
  );
}
