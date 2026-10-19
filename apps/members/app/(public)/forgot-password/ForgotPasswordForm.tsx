"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { requestPasswordResetAction } from "../../../server/auth/password-reset-actions";
import { Button } from "../../_components/ui/Button";
import { inputClassOnPage, Label } from "../../_components/ui/Input";

export function ForgotPasswordForm() {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<{ botUrl?: string; error?: string }>({});

  if (result.botUrl) return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-gold/30 bg-gold/5 p-5">
        <p className="text-paper">Продолжите в Telegram</p>
        <p className="mt-2 text-sm leading-relaxed text-mute">Бот попросит поделиться вашим номером и пришлёт одноразовую ссылку для нового пароля.</p>
      </div>
      <a href={result.botUrl} className="flex min-h-12 w-full items-center justify-center rounded-full bg-gold px-6 font-medium text-ink transition hover:brightness-110">
        Открыть @theboardkz_bot
      </a>
      <Link href="/login" className="block text-center text-sm text-mute hover:text-paper">Вернуться ко входу</Link>
    </div>
  );

  return (
    <form action={(formData) => startTransition(async () => {
      setResult({});
      const response = await requestPasswordResetAction(formData);
      setResult(response.ok ? { botUrl: response.botUrl } : { error: response.error });
    })}>
      {result.error && <p className="mb-4 text-sm text-bordeaux">{result.error}</p>}
      <Label htmlFor="phone">Номер телефона аккаунта</Label>
      <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" required autoFocus placeholder="+7 701 000 00 00" className={`${inputClassOnPage} mb-6`} />
      <Button type="submit" size="md" className="w-full" disabled={pending}>
        {pending ? "Готовим ссылку…" : "Восстановить через Telegram"}
      </Button>
      <p className="mt-5 text-center text-sm text-mute">Нет доступа к номеру? Обратитесь к администратору.</p>
      <Link href="/login" className="mt-5 block text-center text-sm text-gold underline-offset-4 hover:underline">Вернуться ко входу</Link>
    </form>
  );
}
