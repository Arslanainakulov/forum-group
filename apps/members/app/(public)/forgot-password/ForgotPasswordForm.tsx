"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { confirmPasswordResetCodeAction, requestPasswordResetAction } from "../../../server/auth/password-reset-actions";
import { Button } from "../../_components/ui/Button";
import { inputClassOnPage, Label } from "../../_components/ui/Input";

type Challenge = { flowToken: string; maskedPhone: string };

export function ForgotPasswordForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [error, setError] = useState("");

  if (challenge) {
    return (
      <form action={(formData) => startTransition(async () => {
        setError("");
        const response = await confirmPasswordResetCodeAction(challenge.flowToken, formData);
        if (!response.ok) {
          setError(response.error);
          return;
        }
        router.push(response.resetUrl);
      })}>
        <div className="mb-6 rounded-2xl border border-gold/30 bg-gold/5 p-5">
          <p className="text-paper">Проверьте Telegram</p>
          <p className="mt-2 text-sm leading-relaxed text-mute">
            Четырёхзначный код отправлен на номер {challenge.maskedPhone} в системный чат «Verification Codes».
          </p>
        </div>
        {error && <p role="alert" className="mb-4 text-sm text-bordeaux">{error}</p>}
        <Label htmlFor="code">Код из Telegram</Label>
        <input
          id="code"
          name="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{4}"
          maxLength={4}
          required
          autoFocus
          placeholder="0000"
          aria-describedby="code-hint"
          onInput={(event) => {
            event.currentTarget.value = event.currentTarget.value.replace(/\D/g, "").slice(0, 4);
          }}
          className={`${inputClassOnPage} mb-3 text-center font-mono text-3xl tracking-[0.55em] tabular-nums`}
        />
        <p id="code-hint" className="mb-6 text-center text-xs leading-relaxed text-mute">Код действует 10 минут.</p>
        <Button type="submit" size="md" className="w-full" disabled={pending}>
          {pending ? "Проверяем…" : "Продолжить"}
        </Button>
        <button
          type="button"
          onClick={() => { setChallenge(null); setError(""); }}
          disabled={pending}
          className="mt-5 block w-full text-center text-sm text-gold underline-offset-4 hover:underline disabled:opacity-50"
        >
          Изменить номер или получить новый код
        </button>
        <Link href="/login" className="mt-5 block text-center text-sm text-mute hover:text-paper">Вернуться ко входу</Link>
      </form>
    );
  }

  return (
    <form action={(formData) => startTransition(async () => {
      setError("");
      const response = await requestPasswordResetAction(formData);
      if (!response.ok) {
        setError(response.error);
        return;
      }
      setChallenge({ flowToken: response.flowToken, maskedPhone: response.maskedPhone });
    })}>
      {error && <p role="alert" className="mb-4 text-sm text-bordeaux">{error}</p>}
      <Label htmlFor="phone">Номер телефона аккаунта</Label>
      <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" required autoFocus placeholder="+7 701 000 00 00" className={`${inputClassOnPage} mb-4`} />
      <p className="mb-6 text-xs leading-relaxed text-mute">
        Нажимая кнопку, вы соглашаетесь получить одноразовый код в Telegram на указанный номер.
      </p>
      <Button type="submit" size="md" className="w-full" disabled={pending}>
        {pending ? "Отправляем код…" : "Получить код в Telegram"}
      </Button>
      <p className="mt-5 text-center text-sm text-mute">Нет доступа к номеру? Обратитесь к администратору.</p>
      <Link href="/login" className="mt-5 block text-center text-sm text-gold underline-offset-4 hover:underline">Вернуться ко входу</Link>
    </form>
  );
}
