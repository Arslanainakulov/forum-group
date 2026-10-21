"use client";

import { useTransition } from "react";
import { completePasswordResetAction } from "../../../../server/auth/password-reset-actions";
import { Button } from "../../../_components/ui/Button";
import { inputClassOnPage, Label } from "../../../_components/ui/Input";

export function ResetPasswordForm({ token, error }: { token: string; error?: string }) {
  const [pending, startTransition] = useTransition();
  const message = error === "too_short" ? "Пароль должен содержать не менее 8 символов." : error === "mismatch" ? "Пароли не совпадают." : error ? "Ссылка недействительна или истекла." : null;
  return (
    <form action={(formData) => startTransition(() => completePasswordResetAction(token, formData))}>
      {message && <p className="mb-4 text-sm text-bordeaux">{message}</p>}
      <Label htmlFor="newPassword">Новый пароль</Label>
      <input id="newPassword" name="newPassword" type="password" autoComplete="new-password" enterKeyHint="next" minLength={8} required autoFocus className={`${inputClassOnPage} mb-5`} />
      <Label htmlFor="confirmPassword">Повторите пароль</Label>
      <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" enterKeyHint="go" minLength={8} required className={`${inputClassOnPage} mb-7`} />
      <Button type="submit" size="md" className="w-full" disabled={pending}>{pending ? "Сохраняем…" : "Сохранить и войти"}</Button>
    </form>
  );
}
