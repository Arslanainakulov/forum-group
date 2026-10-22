import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { PDFDocument } from "pdf-lib";
import { GET, POST } from "../../app/api/contracts/[token]/route";
import { GET as GET_CABINET_ACCESS } from "../../app/contracts/access/[token]/route";
import { POST as POST_TELEGRAM } from "../../app/api/telegram/contracts/route";
import { createContract, sendContract, uploadContractTemplate } from "../../server/contracts/service";
import { actorByEmail } from "../helpers/fixtures";
import { getActorRoles } from "../../server/auth/authorize";
import { db } from "../../server/db/client";
import { contractSignatures, groups } from "../../server/db/schema";
import { eq } from "drizzle-orm";
let log: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("CONTRACTS_OTP_SECRET", "test-secret-with-at-least-32-characters");
  vi.stubEnv("CONTRACTS_PUBLIC_ORIGIN", "http://localhost:3000");
  log = vi.spyOn(console, "info").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
async function fixture() {
  const actor = await actorByEmail("admin@example.test");
  const roles = await getActorRoles(actor);
  const [group] = await db
    .select()
    .from(groups)
    .where(eq(groups.organizationId, roles.adminOrganizations[0].organizationId))
    .limit(1);
  const template = await PDFDocument.create();
  for (let page = 0; page < 10; page++) template.addPage([595.275591, 841.889764]);
  const pdf = Buffer.from(await template.save());
  await uploadContractTemplate(actor, roles.adminOrganizations[0].organizationId, "participant", "api-template.pdf", pdf);
  const id = await createContract(actor, roles.adminOrganizations[0].organizationId, {
    type: "participant",
    clientName: "Synthetic",
    iin: "900101300001",
    phone: "+77012345678",
    email: "synthetic@example.test",
    address: "г. Астана",
    amount: "10",
    groupId: group.id,
  });
  return { id, pdf, token: await sendContract(actor, id) };
}
function postRequest(token: string, input: unknown, origin = "http://localhost:3000") {
  return new NextRequest(`http://localhost:3001/api/contracts/${token}`, {
    method: "POST",
    headers: {
      origin,
      "content-type": "application/json",
      "user-agent": "synthetic API browser",
      "x-forwarded-for": "203.0.113.7",
    },
    body: JSON.stringify(input),
  });
}
describe("contracts HTTP boundary", () => {
  it("returns the generated PDF, private cache headers, and no PDF bytes in metadata", async () => {
    const { token } = await fixture();
    const response = await GET(new NextRequest(`http://localhost:3001/api/contracts/${token}?pdf=1`), {
      params: { token },
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("content-disposition")).toContain("attachment");
    const generatedPdf = Buffer.from(await response.arrayBuffer());
    expect(generatedPdf.subarray(0, 5).toString()).toBe("%PDF-");
    expect((await PDFDocument.load(generatedPdf)).getPageCount()).toBe(10);
    const metadata = await GET(new NextRequest(`http://localhost:3001/api/contracts/${token}`), { params: { token } });
    expect((await metadata.json()).content.pdf).toBe("available");
  });
  it("blocks foreign origins and records server-derived context on signing", async () => {
    const { token, id } = await fixture();
    const rejected = await POST(postRequest(token, { action: "otp", consent: true }, "https://untrusted.example"), {
      params: { token },
    });
    expect(rejected.status).toBe(403);
    expect(log).not.toHaveBeenCalled();
    const otp = await POST(postRequest(token, { action: "otp", consent: true }), { params: { token } });
    expect(await otp.json()).toEqual({ status: "otp_sent" });
    const code = String(log.mock.calls.at(-1)?.[0]).match(/code=(\d{6})/)![1];
    const signed = await POST(postRequest(token, { action: "verify", consent: true, code }), { params: { token } });
    const signedBody = await signed.json();
    expect(signedBody).toEqual({
      status: "signed",
      cabinetUrl: expect.stringMatching(/^http:\/\/localhost:3001\/contracts\/access\/[a-f0-9]{64}$/),
    });
    const [signature] = await db.select().from(contractSignatures).where(eq(contractSignatures.contractId, id));
    expect(signature.evidence).toMatchObject({ ip: "127.0.0.1", userAgent: "synthetic API browser" });
    expect(signature.evidence.ip).not.toBe("203.0.113.7");

    const accessToken = new URL(signedBody.cabinetUrl).pathname.split("/").at(-1)!;
    const access = await GET_CABINET_ACCESS(new NextRequest(signedBody.cabinetUrl), { params: { token: accessToken } });
    expect(access.status).toBe(307);
    expect(access.headers.get("location")).toContain("/cycle?group=");
    expect(access.cookies.get("fg_session")?.value).toBeTruthy();

    const replay = await GET_CABINET_ACCESS(new NextRequest(signedBody.cabinetUrl), { params: { token: accessToken } });
    expect(replay.headers.get("location")).toContain("/login?error=invalid");
  });
  it("binds the matching Telegram contact and delivers the code without exposing it to the browser", async () => {
    const { token, id } = await fixture();
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "123456:test-token");
    vi.stubEnv("TELEGRAM_BOT_USERNAME", "ForumGroupsContractsBot");
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "telegram-webhook-secret");
    const telegramFetch = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      new Response(JSON.stringify({ ok: true, result: {} }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", telegramFetch);

    const linkResponse = await POST(
      postRequest(token, { action: "telegram_link", consent: true }),
      { params: { token } },
    );
    const linkBody = await linkResponse.json();
    expect(linkBody.botUrl).toMatch(/^https:\/\/t\.me\/ForumGroupsContractsBot\?start=[a-f0-9]{64}$/);
    const bindingToken = new URL(linkBody.botUrl).searchParams.get("start")!;
    const webhook = (message: unknown, secret = "telegram-webhook-secret") =>
      POST_TELEGRAM(
        new NextRequest("http://localhost:3001/api/telegram/contracts", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-telegram-bot-api-secret-token": secret,
          },
          body: JSON.stringify({ message }),
        }),
      );

    expect((await webhook({ text: `/start ${bindingToken}`, chat: { id: 42 }, from: { id: 7 } })).status).toBe(200);
    expect(
      (
        await webhook({
          chat: { id: 42 },
          from: { id: 7 },
          contact: { user_id: 7, phone_number: "77012345678" },
        })
      ).status,
    ).toBe(200);
    const status = await POST(postRequest(token, { action: "telegram_status" }), { params: { token } });
    expect(await status.json()).toEqual({ telegramStatus: "verified" });

    const otp = await POST(postRequest(token, { action: "otp", consent: true }), { params: { token } });
    expect(await otp.json()).toEqual({ status: "otp_sent" });
    expect(log).not.toHaveBeenCalled();
    const deliveredBodies = telegramFetch.mock.calls.map((call) => JSON.parse(String(call[1]?.body ?? "{}")));
    const codeMessage = deliveredBodies.find((body) => String(body.text).includes("Код подтверждения договора"));
    const code = String(codeMessage?.text).match(/(\d{6})/)?.[1];
    expect(code).toMatch(/^\d{6}$/);
    const signed = await POST(postRequest(token, { action: "verify", consent: true, code }), { params: { token } });
    expect((await signed.json()).status).toBe("signed");
    const [signature] = await db.select().from(contractSignatures).where(eq(contractSignatures.contractId, id));
    expect(signature.evidence).toMatchObject({
      method: "telegram_otp",
      phone: "+77012345678",
      telegramUserId: "7",
      telegramVerifiedPhone: "+77012345678",
    });
    expect((await webhook({}, "wrong-secret")).status).toBe(403);
  });

  it("accepts a webhook secret derived from the bot token", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "123456:test-token");
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "different-configured-secret");
    const { createHash } = await import("node:crypto");
    const derived = createHash("sha256").update("telegram-webhook:123456:test-token").digest("hex");
    const response = await POST_TELEGRAM(new NextRequest("http://localhost:3001/api/telegram/contracts", {
      method: "POST",
      headers: { "x-telegram-bot-api-secret-token": derived },
      body: "{}",
    }));
    expect(response.status).toBe(200);
  });
});
