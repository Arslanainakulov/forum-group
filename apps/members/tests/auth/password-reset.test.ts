import { afterEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "../../server/db/client";
import { passwordResetRequests, profiles, sessions } from "../../server/db/schema";
import { completePasswordReset, confirmPasswordResetCode, getPasswordResetStatus, requestPasswordReset } from "../../server/auth/password-reset";
import { createSession } from "../../server/auth/session";
import { verifyPassword } from "../../server/auth/password";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Telegram Gateway password recovery", () => {
  it("sends and verifies a four-digit code, resets the password once, and revokes old sessions", async () => {
    vi.stubEnv("TELEGRAM_GATEWAY_ACCESS_TOKEN", "gateway-test-token");
    const requests: Array<{ url: string; body: Record<string, unknown> }> = [];
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const body = JSON.parse(String(init?.body ?? "{}"));
      requests.push({ url, body });
      if (url.endsWith("/sendVerificationMessage")) {
        return new Response(JSON.stringify({ ok: true, result: { request_id: "gateway-request-1" } }), { status: 200 });
      }
      return new Response(JSON.stringify({
        ok: true,
        result: { request_id: "gateway-request-1", verification_status: { status: body.code === "2048" ? "code_valid" : "code_invalid" } },
      }), { status: 200 });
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
      const { flowToken } = await requestPasswordReset(profile.phone!);
      expect(requests[0]).toMatchObject({
        url: "https://gatewayapi.telegram.org/sendVerificationMessage",
        body: { phone_number: profile.phone, code_length: 4, ttl: 600 },
      });
      await expect(confirmPasswordResetCode(flowToken, "0000")).rejects.toThrow("Неверный код");
      const { resetToken } = await confirmPasswordResetCode(flowToken, "2048");
      expect(requests.at(-1)).toMatchObject({
        url: "https://gatewayapi.telegram.org/checkVerificationStatus",
        body: { request_id: "gateway-request-1", code: "2048" },
      });
      expect(resetToken).toBeTruthy();
      expect(await getPasswordResetStatus(resetToken)).not.toBeNull();

      const profileId = await completePasswordReset(resetToken, "новый-пароль-123");
      expect(profileId).toBe(profile.id);
      const [updated] = await db.select().from(profiles).where(eq(profiles.id, profile.id));
      expect(await verifyPassword("новый-пароль-123", updated.passwordHash)).toBe(true);
      expect(await db.select().from(sessions).where(eq(sessions.profileId, profile.id))).toHaveLength(0);
      expect(await getPasswordResetStatus(resetToken)).toBeNull();
      await expect(completePasswordReset(resetToken, "ещё-один-пароль")).rejects.toThrow();
    } finally {
      await db.delete(passwordResetRequests).where(eq(passwordResetRequests.profileId, profile.id));
      await db.delete(sessions).where(eq(sessions.profileId, profile.id));
      await db.delete(profiles).where(eq(profiles.id, profile.id));
    }
  });
});
