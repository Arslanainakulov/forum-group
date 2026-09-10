import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { PDFDocument } from "pdf-lib";
import { GET, POST } from "../../app/api/contracts/[token]/route";
import { GET as GET_CABINET_ACCESS } from "../../app/contracts/access/[token]/route";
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
});
