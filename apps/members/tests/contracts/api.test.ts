import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET, POST } from "../../app/api/contracts/[token]/route";
import { createContract, sendContract } from "../../server/contracts/service";
import { actorByEmail } from "../helpers/fixtures";
import { getActorRoles } from "../../server/auth/authorize";
import { db } from "../../server/db/client";
import { contractSignatures } from "../../server/db/schema";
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
  const pdf = Buffer.from("%PDF-1.4\nsynthetic byte-preservation fixture\n%%EOF");
  const id = await createContract(actor, roles.adminOrganizations[0].organizationId, {
    title: "PDF test",
    number: "PDF-test",
    clientName: "Synthetic",
    phone: "+77012345678",
    amount: "10",
    text: "",
    pdf: pdf.toString("base64"),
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
  it("returns the exact PDF, private cache headers, and no PDF bytes in metadata", async () => {
    const { token, pdf } = await fixture();
    const response = await GET(new NextRequest(`http://localhost:3001/api/contracts/${token}?pdf=1`), {
      params: { token },
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("content-disposition")).toContain("attachment");
    expect(Buffer.from(await response.arrayBuffer())).toEqual(pdf);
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
    expect(await signed.json()).toEqual({ status: "signed" });
    const [signature] = await db.select().from(contractSignatures).where(eq(contractSignatures.contractId, id));
    expect(signature.evidence).toMatchObject({ ip: "127.0.0.1", userAgent: "synthetic API browser" });
    expect(signature.evidence.ip).not.toBe("203.0.113.7");
  });
});
