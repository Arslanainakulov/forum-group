"use server";

import { redirect } from "next/navigation";
import { createSession } from "./session";
import { setSessionCookie } from "./cookies";
import { completePasswordReset, PasswordResetError, requestPasswordReset } from "./password-reset";

export type PasswordResetRequestResult = { ok: true; botUrl: string } | { ok: false; error: string };

export async function requestPasswordResetAction(formData: FormData): Promise<PasswordResetRequestResult> {
  try {
    const result = await requestPasswordReset(String(formData.get("phone") ?? ""));
    return { ok: true, botUrl: result.botUrl };
  } catch (error) {
    return { ok: false, error: error instanceof PasswordResetError ? error.message : "Не удалось начать восстановление. Попробуйте позже" };
  }
}

export async function completePasswordResetAction(rawToken: string, formData: FormData): Promise<void> {
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  const fail = (error: string) => redirect(`/reset-password/${rawToken}?error=${encodeURIComponent(error)}`);
  if (newPassword.length < 8) fail("too_short");
  if (newPassword !== confirmPassword) fail("mismatch");
  let profileId: string;
  try {
    profileId = await completePasswordReset(rawToken, newPassword);
  } catch {
    fail("invalid");
  }
  const sessionToken = await createSession(profileId!);
  setSessionCookie(sessionToken);
  redirect("/account");
}
