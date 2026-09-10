"use client";
import { useEffect, useState } from "react";
type Contract = {
  content: {
    type: "participant" | "addendum" | "other";
    title: string;
    number: string;
    clientName: string;
    iin: string;
    phone: string;
    amount: string;
    text: string;
    pdf: string | null;
    groupNumber: number;
    groupName: string;
  };
  status: string;
  hash: string;
  snapshotHash: string;
  version: number;
};
export function SigningForm({ token }: { token: string }) {
  const [data, setData] = useState<Contract | null>(null);
  const [error, setError] = useState("");
  const [consent, setConsent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const url = `/api/contracts/${encodeURIComponent(token)}`;
  useEffect(() => {
    fetch(url, { cache: "no-store" })
      .then((r) => r.json())
      .then((r) => (r.error ? setError(r.error) : setData(r)))
      .catch(() => setError("Не удалось загрузить договор"));
  }, [url]);
  async function submit(action: "otp" | "verify") {
    setBusy(true);
    setError("");
    try {
      const r = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, consent, code }),
      });
      const value = await r.json();
      if (value.error) setError(value.error);
      else if (value.cabinetUrl) {
        setData((d) => (d ? { ...d, status: value.status } : d));
        window.location.assign(value.cabinetUrl);
      } else setData((d) => (d ? { ...d, status: value.status } : d));
    } catch {
      setError("Ошибка соединения. Повторите запрос.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="max-w-3xl mx-auto p-6 space-y-5">
      <h1 className="text-3xl">Подписание договора</h1>
      {error && <p role="alert">{error}</p>}
      {!data && !error && <p>Загрузка…</p>}
      {data && (
        <>
          <h2>
            {data.content.title} · № {data.content.number}
          </h2>
          <p>
            {data.content.type === "participant"
              ? "Договор участника"
              : data.content.type === "addendum"
                ? "Дополнительное соглашение"
                : "Другой договор"}
          </p>
          <p>
            {data.content.clientName} · ИИН/БИН {data.content.iin} · {data.content.phone} · {data.content.amount} ₸
          </p>
          <p>Группа №{data.content.groupNumber} — {data.content.groupName}</p>
          {data.content.pdf ? (
            <a className="underline" href={`${url}?pdf=1`}>
              Скачать PDF договора
            </a>
          ) : (
            <pre className="whitespace-pre-wrap font-sans border border-line p-4">{data.content.text}</pre>
          )}
          <p className="text-xs break-all">
            Версия {data.version} · SHA-256 документа: {data.hash}
          </p>
          <p className="text-xs break-all">SHA-256 версии с реквизитами: {data.snapshotHash}</p>
          {data.status === "signed" ? (
            <p role="status">Договор подписан. Открываем личный кабинет участника…</p>
          ) : (
            <>
              <label className="flex gap-3">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />Я ознакомился
                и принимаю условия договора
              </label>
              <button className="border border-brass p-3" disabled={!consent || busy} onClick={() => submit("otp")}>
                Получить SMS-код
              </button>
              {data.status === "otp_sent" && (
                <form
                  className="space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void submit("verify");
                  }}
                >
                  <p>Тестовый режим: код доступен только в серверном журнале разработчика.</p>
                  <label>
                    SMS-код
                    <input
                      className="block bg-ink border border-line p-3"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      required
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                    />
                  </label>
                  <button className="border border-brass p-3" disabled={!consent || busy}>
                    Подтвердить договор
                  </button>
                </form>
              )}
            </>
          )}
        </>
      )}
    </main>
  );
}
