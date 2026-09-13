"use client";

// Extracted from page.tsx so submit can show a pending state — the page itself stays a
// server component (it reads searchParams for the post-redirect error/phone). Same
// useTransition pattern already established in OnboardingForm.tsx. This matters because
// a login round trip has measured cross-region latency (Vercel iad1 <-> Tencent Singapore,
// up to ~3-4s per server-log timings from 2026-08-06) — without a pending state the button
// looked inert during that wait.

import { useTransition } from "react";
import { loginAction } from "../../../server/auth/actions";
import { inputClassOnPage, Label } from "../../_components/ui/Input";
import { Button } from "../../_components/ui/Button";

export function LoginForm({ initialPhone, hasError }: { initialPhone: string; hasError: boolean }) {
  const [pending, startTransition] = useTransition();

  return (
    <form
      action={(formData) => {
        startTransition(() => {
          loginAction(formData);
        });
      }}
    >
      {hasError && <p className="text-sm text-bordeaux mb-4">Неверный номер телефона или пароль.</p>}

      <Label htmlFor="phone">Номер телефона</Label>
      <input
        id="phone"
        name="phone"
        type="tel"
        inputMode="tel"
        required
        autoFocus
        defaultValue={initialPhone}
        placeholder="+7 701 000 00 00"
        className={`${inputClassOnPage} mb-5`}
      />

      <Label htmlFor="password">Пароль</Label>
      <input id="password" name="password" type="password" required placeholder="Пароль" className={`${inputClassOnPage} mb-8`} />

      <Button type="submit" size="md" className="w-full" disabled={pending}>
        {pending ? "Входим…" : "Войти"} {!pending && <span aria-hidden>→</span>}
      </Button>
    </form>
  );
}
