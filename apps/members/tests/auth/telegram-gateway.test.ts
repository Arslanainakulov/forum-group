import { afterEach, describe, expect, it, vi } from "vitest";
import { sendPasswordResetCode, verifyPasswordResetCode } from "../../server/auth/telegram-gateway";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Telegram Gateway client", () => {
  it("requests a four-digit code and verifies the submitted value", async () => {
    vi.stubEnv("TELEGRAM_GATEWAY_ACCESS_TOKEN", "gateway-test-token");
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), init });
      const result = String(input).endsWith("/sendVerificationMessage")
        ? { request_id: "request-123" }
        : { request_id: "request-123", verification_status: { status: "code_valid" } };
      return new Response(JSON.stringify({ ok: true, result }), { status: 200 });
    }));

    await expect(sendPasswordResetCode("+77011234567")).resolves.toBe("request-123");
    await expect(verifyPasswordResetCode("request-123", "2048")).resolves.toBe("code_valid");

    expect(calls).toHaveLength(2);
    expect(calls[0].init?.headers).toMatchObject({ Authorization: "Bearer gateway-test-token" });
    expect(JSON.parse(String(calls[0].init?.body))).toEqual({
      phone_number: "+77011234567",
      code_length: 4,
      ttl: 600,
    });
    expect(JSON.parse(String(calls[1].init?.body))).toEqual({ request_id: "request-123", code: "2048" });
  });
});
