"use server";

import { redirect } from "next/navigation";
import { createSession } from "./session";
import { setSessionCookie } from "./cookies";
import { completePasswordReset, confirmPasswordResetCode, PasswordResetError, requestPasswordReset } from "./password-reset";

export type PasswordResetRequestResult =
  | { ok: true; flowToken: string; maskedPhone: string }
  | { ok: false; error: string };

export type PasswordResetCodeResult =
  | { ok: true; resetUrl: string }
  | { ok: false; error: string };

export async function requestPasswordResetAction(formData: FormData): Promise<PasswordResetRequestResult> {
  try {
    const result = await requestPasswordReset(String(formData.get("phone") ?? ""));
    return { ok: true, flowToken: result.flowToken, maskedPhone: result.maskedPhone };
  } catch (error) {
    return { ok: false, error: error instanceof PasswordResetError ? error.message : "Не удалось начать восстановление. Попробуйте позже" };
  }
}

export async function confirmPasswordResetCodeAction(flowToken: string, formData: FormData): Promise<PasswordResetCodeResult> {
  try {
    const { resetToken } = await confirmPasswordResetCode(flowToken, String(formData.get("code") ?? ""));
    return { ok: true, resetUrl: `/reset-password/${resetToken}` };
  } catch (error) {
    return { ok: false, error: error instanceof PasswordResetError ? error.message : "Не удалось проверить код. Попробуйте позже" };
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
