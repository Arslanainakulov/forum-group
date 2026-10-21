"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { requestPasswordResetAction } from "../../../server/auth/password-reset-actions";
import { Button } from "../../_components/ui/Button";
import { inputClassOnPage, Label } from "../../_components/ui/Input";

export function ForgotPasswordForm() {
  const [pending, startTransition] = useTransition();
  const [botUrl, setBotUrl] = useState("");
  const [error, setError] = useState("");

  if (botUrl) return (
    <div className="space-y-5" aria-live="polite">
      <div className="rounded-2xl border border-gold/30 bg-gold/5 p-5">
        <p className="text-paper">Открываем Telegram…</p>
        <p className="mt-2 text-sm leading-relaxed text-mute">
          Если Telegram не открылся автоматически, нажмите кнопку ниже. В боте останется подтвердить номер и перейти по кнопке для нового пароля.
        </p>
      </div>
      <a href={botUrl} className="flex min-h-12 w-full items-center justify-center rounded-full bg-gold px-6 font-medium text-ink transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold">
        Открыть @theboardkz_bot
      </a>
      <button
        type="button"
        onClick={() => { setBotUrl(""); setError(""); }}
        className="block w-full text-center text-sm text-gold underline-offset-4 hover:underline"
      >
        Изменить номер
      </button>
      <Link href="/login" className="block text-center text-sm text-mute hover:text-paper">Вернуться ко входу</Link>
    </div>
  );

  return (
    <form action={(formData) => startTransition(async () => {
      setError("");
      const response = await requestPasswordResetAction(formData);
      if (!response.ok) {
        setError(response.error);
        return;
      }
      setBotUrl(response.botUrl);
      window.location.assign(response.botUrl);
    })}>
      {error && <p role="alert" className="mb-4 text-sm text-bordeaux">{error}</p>}
      <Label htmlFor="phone">Номер телефона аккаунта</Label>
      <input
        id="phone"
        name="phone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        enterKeyHint="go"
        required
        autoFocus
        placeholder="+7 701 000 00 00"
        className={`${inputClassOnPage} mb-4`}
      />
      <p className="mb-6 text-xs leading-relaxed text-mute">
        После нажатия откроется @theboardkz_bot. Подтверждать номер вручную не потребуется — Telegram предложит его подставить.
      </p>
      <Button type="submit" size="md" className="w-full" disabled={pending}>
        {pending ? "Открываем Telegram…" : "Продолжить в Telegram"}
      </Button>
      <p className="mt-5 text-center text-sm text-mute">Нет доступа к номеру? Обратитесь к администратору.</p>
      <Link href="/login" className="mt-5 block text-center text-sm text-gold underline-offset-4 hover:underline">Вернуться ко входу</Link>
    </form>
  );
}
