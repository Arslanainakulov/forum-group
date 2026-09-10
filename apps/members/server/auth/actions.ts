"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { profiles } from "../db/schema";
import { hashPassword, verifyPassword } from "./password";
import { createSession, destroySession } from "./session";
import { setSessionCookie, clearSessionCookie, getSessionToken } from "./cookies";
import { requireAuthenticated } from "./current-actor";
import { normalizePhone } from "./phone";

export async function loginAction(formData: FormData): Promise<void> {
  const phone = normalizePhone(String(formData.get("phone") ?? "")) ?? "";
  const password = String(formData.get("password") ?? "");

  const fail = () => redirect(`/login?error=invalid&phone=${encodeURIComponent(phone)}`);
  if (!phone || !password) fail();

  const rows = await db
    .select({
      id: profiles.id,
      accessStatus: profiles.accessStatus,
      passwordHash: profiles.passwordHash,
      mustChangePassword: profiles.mustChangePassword,
    })
    .from(profiles)
    .where(eq(profiles.phone, phone))
    .limit(1);
  const profile = rows[0];

  // Invitation-only: identical failure for "no such phone" and "wrong password" so this
  // can't be used to enumerate which phone numbers are invited.
  if (!profile || profile.accessStatus !== "active") fail();
  const passwordOk = await verifyPassword(password, profile!.passwordHash);
  if (!passwordOk) fail();

  await db.update(profiles).set({ lastLoginAt: new Date() }).where(eq(profiles.id, profile!.id));

  const token = await createSession(profile!.id);
  setSessionCookie(token);
  redirect(profile!.mustChangePassword ? "/account/change-password" : "/account");
}

export async function logoutAction(): Promise<void> {
  const token = getSessionToken();
  if (token) await destroySession(token);
  clearSessionCookie();
  redirect("/login");
}

export type ChangePasswordResult = { ok: true } | { ok: false; error: string };

export async function changePasswordAction(formData: FormData): Promise<void> {
  const actor = await requireAuthenticated();
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  const requestedNext = String(formData.get("next") ?? "");
  const next = /^\/cycle(?:\?group=[0-9a-f-]{36})?$/.test(requestedNext) ? requestedNext : "/account";

  const fail = (error: string) =>
    redirect(`/account/change-password?error=${encodeURIComponent(error)}&next=${encodeURIComponent(next)}`);

  if (newPassword.length < 8) fail("too_short");
  if (newPassword !== confirmPassword) fail("mismatch");

  const passwordHash = await hashPassword(newPassword);
  await db
    .update(profiles)
    .set({ passwordHash, mustChangePassword: false })
    .where(eq(profiles.id, actor.profileId));

  redirect(next);
}
