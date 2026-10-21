import { afterEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "../../server/db/client";
import { passwordResetRequests, profiles, sessions } from "../../server/db/schema";
import { completePasswordReset, getPasswordResetStatus, requestPasswordReset } from "../../server/auth/password-reset";
import { handleTelegramUpdate } from "../../server/contracts/telegram";
import { createSession } from "../../server/auth/session";
import { verifyPassword } from "../../server/auth/password";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Telegram password recovery", () => {
  it("verifies the account phone, resets the password once, and revokes old sessions", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "123456:test-token");
    vi.stubEnv("TELEGRAM_BOT_USERNAME", "theboardkz_bot");
    vi.stubEnv("MEMBERS_APP_ORIGIN", "http://localhost:3001");
    const sent: Array<Record<string, unknown>> = [];
    vi.stubGlobal("fetch", vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      sent.push(JSON.parse(String(init?.body ?? "{}")));
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }));

    const marker = `${Date.now()}-${Math.random()}`;
    const [profile] = await db.insert(profiles).values({
      fullName: "Тест Восстановления",
      email: `reset-${marker}@example.test`,
      phone: `+77${String(Date.now()).slice(-9)}`,
      accessStatus: "active",
    }).returning();
    try {
      const oldSession = await createSession(profile.id);
      expect(oldSession).toBeTruthy();
      const { botUrl } = await requestPasswordReset(profile.phone!);
      expect(botUrl).toContain("https://t.me/theboardkz_bot?start=pw_");
      const payload = new URL(botUrl).searchParams.get("start")!;
      await handleTelegramUpdate({ message: { text: `/start ${payload}`, chat: { id: 101 }, from: { id: 202 } } });
      expect(sent.at(-1)?.reply_markup).toMatchObject({
        keyboard: [[{ text: "Подтвердить номер", request_contact: true }]],
      });
      await handleTelegramUpdate({ message: { chat: { id: 101 }, from: { id: 202 }, contact: { user_id: 202, phone_number: profile.phone! } } });
      const resetMessage = sent.find((body) => JSON.stringify(body.reply_markup).includes("/reset-password/"));
      const resetUrl = String(((resetMessage?.reply_markup as { inline_keyboard?: Array<Array<{ url?: string }>> })?.inline_keyboard?.[0]?.[0]?.url));
      const resetToken = resetUrl.match(/\/reset-password\/([A-Za-z0-9_-]{32})/)?.[1];
      expect(resetToken).toBeTruthy();
      expect(resetUrl).toMatch(/^http:\/\/localhost:3001\/reset-password\//);
      expect(await getPasswordResetStatus(resetToken!)).not.toBeNull();

      const profileId = await completePasswordReset(resetToken!, "новый-пароль-123");
      expect(profileId).toBe(profile.id);
      const [updated] = await db.select().from(profiles).where(eq(profiles.id, profile.id));
      expect(await verifyPassword("новый-пароль-123", updated.passwordHash)).toBe(true);
      expect(await db.select().from(sessions).where(eq(sessions.profileId, profile.id))).toHaveLength(0);
      expect(await getPasswordResetStatus(resetToken!)).toBeNull();
      await expect(completePasswordReset(resetToken!, "ещё-один-пароль")).rejects.toThrow();
    } finally {
      await db.delete(passwordResetRequests).where(eq(passwordResetRequests.profileId, profile.id));
      await db.delete(sessions).where(eq(sessions.profileId, profile.id));
      await db.delete(profiles).where(eq(profiles.id, profile.id));
    }
  });
});
