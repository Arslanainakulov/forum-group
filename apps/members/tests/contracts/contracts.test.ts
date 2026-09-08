import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "../../server/db/client";
import {
  contracts,
  contractVersions,
  contractOtps,
  contractSignatures,
  contractEvents,
  organizations,
} from "../../server/db/schema";
import { actorByEmail } from "../helpers/fixtures";
import { createContract, sendContract, publicContract } from "../../server/contracts/service";
import { CONSENT, newToken, sha256, snapshot, validateContent, type Content } from "../../server/contracts/core";
const content: Content = {
  title: "Участие",
  number: "MVP-1",
  clientName: "Тестовый клиент",
  phone: "+77012345678",
  amount: "12000.50",
  text: "Неизменяемый текст договора",
  pdf: null,
};
let log: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("CONTRACTS_OTP_SECRET", "test-secret-with-at-least-32-characters");
  log = vi.spyOn(console, "info").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
async function fixture() {
  const actor = await actorByEmail("admin@example.test");
  const [org] = await db.select().from(organizations).limit(1);
  const id = await createContract(actor, org.id, content);
  return { actor, id, token: await sendContract(actor, id) };
}
function loggedCode() {
  const line = String(log.mock.calls.at(-1)?.[0]);
  return line.match(/code=(\d{6})/)![1];
}
describe("contracts MVP", () => {
  it("validates content and hashes exact UTF-8/PDF bytes", () => {
    expect(snapshot(content).documentHash).toBe(sha256(Buffer.from(content.text)));
    expect(() => validateContent({ ...content, phone: "123" })).toThrow();
    expect(() => validateContent({ ...content, pdf: Buffer.from("%PDF-test").toString("base64") })).toThrow();
    expect(() => validateContent({ ...content, text: "", pdf: Buffer.from("not pdf").toString("base64") })).toThrow();
  });
  it("enforces org isolation for create and send", async () => {
    const { actor, id } = await fixture();
    const [other] = await db.insert(organizations).values({ name: "Contracts isolated org" }).returning();
    await expect(createContract(actor, other.id, content)).rejects.toThrow();
    const participant = await actorByEmail("alice@example.test");
    await expect(sendContract(participant, id)).rejects.toThrow();
  });
  it("runs full flow, hides OTP, captures evidence and prevents concurrent replay", async () => {
    const { id, token } = await fixture();
    const view = await publicContract(token, "view");
    expect(view.status).toBe("viewed");
    await expect(publicContract(token, "otp", { consent: false })).rejects.toThrow();
    const response = await publicContract(token, "otp", { consent: true });
    expect(response).toEqual({ status: "otp_sent" });
    const code = loggedCode();
    expect(JSON.stringify(response)).not.toContain(code);
    const result = await Promise.all([
      publicContract(token, "verify", { consent: true, code, ip: "127.0.0.1", userAgent: "test browser" }),
      publicContract(token, "verify", { consent: true, code }),
    ]);
    expect(result.every((r) => r.status === "signed")).toBe(true);
    const signatures = await db.select().from(contractSignatures).where(eq(contractSignatures.contractId, id));
    expect(signatures).toHaveLength(1);
    expect(signatures[0].evidence).toMatchObject({
      phone: content.phone,
      fullName: content.clientName,
      documentHash: sha256(content.text),
      version: 1,
      consentText: CONSENT,
      status: "signed",
      method: "development_otp",
    });
    const audit = await db.select().from(contractEvents).where(eq(contractEvents.contractId, id));
    expect(audit.map((x) => x.action)).toEqual(
      expect.arrayContaining(["draft_created", "sent", "viewed", "otp_sent", "signed"]),
    );
    await expect(
      db.update(contractVersions).set({ payload: "tampered" }).where(eq(contractVersions.contractId, id)),
    ).rejects.toThrow();
    await expect(
      db
        .update(contracts)
        .set({ content: { ...content, text: "tampered" } })
        .where(eq(contracts.id, id)),
    ).rejects.toThrow();
    await expect(
      db.update(contractSignatures).set({ evidence: {} }).where(eq(contractSignatures.contractId, id)),
    ).rejects.toThrow();
  });
  it("locks after five wrong codes and cannot reset attempts by resend", async () => {
    const { id, token } = await fixture();
    await publicContract(token, "otp", { consent: true });
    for (let i = 0; i < 5; i++)
      expect(await publicContract(token, "verify", { consent: true, code: "000000" })).toHaveProperty("error");
    const [otp] = await db.select().from(contractOtps).where(eq(contractOtps.contractId, id));
    expect(otp.attempts).toBe(5);
    expect(await publicContract(token, "verify", { consent: true, code: loggedCode() })).toHaveProperty("error");
    await expect(publicContract(token, "otp", { consent: true })).rejects.toThrow();
  });
  it("enforces cooldown, code expiry and invalid tokens", async () => {
    const { id, token } = await fixture();
    await publicContract(token, "otp", { consent: true });
    const code = loggedCode();
    await expect(publicContract(token, "otp", { consent: true })).rejects.toThrow();
    await db
      .update(contractOtps)
      .set({ expiresAt: new Date(0) })
      .where(eq(contractOtps.contractId, id));
    expect(await publicContract(token, "verify", { consent: true, code })).toHaveProperty("error");
    await expect(publicContract("a".repeat(64), "view")).rejects.toThrow();
  });
  it("disables fake SMS in production without writing OTP or logging", async () => {
    const { token } = await fixture();
    vi.stubEnv("NODE_ENV", "production");
    await expect(publicContract(token, "otp", { consent: true })).rejects.toThrow();
    expect(log).not.toHaveBeenCalled();
  });
  it("rejects expired links and audits expiry", async () => {
    const actor = await actorByEmail("admin@example.test");
    const [org] = await db.select().from(organizations).limit(1);
    const id = await createContract(actor, org.id, content);
    // Construct an already expired sent fixture while still draft; guard freezes it afterward.
    await db.insert(contractVersions).values({ contractId: id, ...snapshot(content) });
    const token = newToken();
    await db
      .update(contracts)
      .set({ tokenHash: sha256(token), expiresAt: new Date(0), status: "sent" })
      .where(eq(contracts.id, id));
    expect(await publicContract(token, "view")).toHaveProperty("error");
    const [row] = await db.select().from(contracts).where(eq(contracts.id, id));
    expect(row.status).toBe("expired");
  });
});
