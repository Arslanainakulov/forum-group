import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import { PDFDocument } from "pdf-lib";
import { and, eq } from "drizzle-orm";
import { db } from "../../server/db/client";
import {
  contracts,
  contractVersions,
  contractOtps,
  contractSignatures,
  contractEvents,
  contractAccessTokens,
  organizations,
  groups,
  profiles,
  groupMemberships,
} from "../../server/db/schema";
import { actorByEmail } from "../helpers/fixtures";
import { createContract, sendContract, publicContract, uploadContractTemplate } from "../../server/contracts/service";
import { CONSENT, formatContractAmount, newToken, normalizeContractAmount, normalizeContractPhone, sha256, snapshot, validateContent, type Content } from "../../server/contracts/core";
const content: Content = {
  type: "participant",
  title: "Участие",
  number: "MVP-1",
  clientName: "Тестовый клиент",
  iin: "900101300001",
  phone: "+77012345678",
  email: "client@example.test",
  address: "г. Астана",
  amount: "12000.50",
  firstPayment: "6000.25",
  secondPayment: "3000.12",
  thirdPayment: "3000.13",
  text: "Неизменяемый текст договора",
  pdf: null,
  groupId: "00000000-0000-0000-0000-000000000001",
  groupNumber: 3,
  groupName: "Тестовая группа",
  templateId: "00000000-0000-0000-0000-000000000002",
  templateVersion: 1,
  templateHash: "a".repeat(64),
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
  const [group] = await db.select().from(groups).where(eq(groups.organizationId, org.id)).limit(1);
  const template = await PDFDocument.create();
  for (let page = 0; page < 10; page++) template.addPage([595.275591, 841.889764]);
  await uploadContractTemplate(actor, org.id, "participant", "test-template.pdf", Buffer.from(await template.save()));
  const id = await createContract(actor, org.id, {
    type: "participant",
    clientName: content.clientName,
    iin: content.iin,
    phone: content.phone,
    email: content.email,
    address: content.address,
    amount: content.amount,
    groupId: group.id,
  });
  return { actor, group, id, token: await sendContract(actor, id) };
}
function loggedCode() {
  const line = String(log.mock.calls.at(-1)?.[0]);
  return line.match(/code=(\d{6})/)![1];
}
describe("contracts MVP", () => {
  it("accepts common Kazakhstan phone formats and formats amounts for the PDF", () => {
    for (const phone of ["7019796928", "77019796928", "+7 (701) 979-69-28", "87019796928"])
      expect(normalizeContractPhone(phone)).toBe("+77019796928");
    expect(() => normalizeContractPhone("70197")).toThrow();
    for (const amount of ["1500000", "1 500 000", "1,500,000", "1.500.000"])
      expect(normalizeContractAmount(amount)).toBe("1500000");
    expect(normalizeContractAmount("1 500 000,50")).toBe("1500000.50");
    expect(formatContractAmount("1500000.50")).toBe("1 500 000,50");
  });
  it("validates content and hashes exact UTF-8/PDF bytes", () => {
    expect(snapshot(content).documentHash).toBe(sha256(Buffer.from(content.text)));
    expect(() => validateContent({ ...content, phone: "123" })).toThrow();
    expect(() => validateContent({ ...content, pdf: Buffer.from("%PDF-test").toString("base64") })).toThrow();
    expect(() => validateContent({ ...content, text: "", pdf: Buffer.from("not pdf").toString("base64") })).toThrow();
  });
  it("assigns consecutive numbers inside a group and calculates 50/25/25 payments", async () => {
    const actor = await actorByEmail("admin@example.test");
    const [org] = await db.select().from(organizations).limit(1);
    const [group] = await db
      .insert(groups)
      .values({ organizationId: org.id, number: 9999, name: "Группа проверки нумерации" })
      .onConflictDoUpdate({
        target: [groups.organizationId, groups.number],
        set: { name: "Группа проверки нумерации" },
      })
      .returning();
    const template = await PDFDocument.create();
    for (let page = 0; page < 10; page++) template.addPage([595.275591, 841.889764]);
    await uploadContractTemplate(actor, org.id, "participant", "numbering-template.pdf", Buffer.from(await template.save()));
    const input = {
      type: "participant" as const,
      clientName: content.clientName,
      iin: content.iin,
      phone: "7012345678",
      email: content.email,
      address: content.address,
      amount: "1 000 000,00",
      groupId: group.id,
    };
    const firstId = await createContract(actor, org.id, input);
    const secondId = await createContract(actor, org.id, input);
    const [first] = await db.select().from(contracts).where(eq(contracts.id, firstId));
    const [second] = await db.select().from(contracts).where(eq(contracts.id, secondId));
    expect(second.sequenceNumber).toBe(first.sequenceNumber! + 1);
    expect(first.content.number).toBe(`${group.number}-${first.sequenceNumber}`);
    expect(first.content).toMatchObject({
      amount: "1000000",
      phone: "+77012345678",
      firstPayment: "500000",
      secondPayment: "250000",
      thirdPayment: "250000",
      groupId: group.id,
    });
  });
  it("returns the existing contract when the same form submission is repeated", async () => {
    const { actor, group } = await fixture();
    const input = {
      type: "participant" as const,
      clientName: "Повторное нажатие",
      iin: "900101300001",
      phone: "87012345678",
      email: "retry@example.test",
      address: "г. Астана",
      amount: "1500000",
      groupId: group.id,
      creationKey: "11111111-1111-4111-8111-111111111111",
    };
    const firstId = await createContract(actor, group.organizationId, input);
    const repeatedId = await createContract(actor, group.organizationId, input);
    expect(repeatedId).toBe(firstId);
  });
  it("enforces org isolation for create and send", async () => {
    const { actor, id } = await fixture();
    const [other] = await db.insert(organizations).values({ name: "Contracts isolated org" }).returning();
    await expect(createContract(actor, other.id, content)).rejects.toThrow();
    const participant = await actorByEmail("alice@example.test");
    await expect(sendContract(participant, id)).rejects.toThrow();
  });
  it("runs full flow, hides OTP, captures evidence and prevents concurrent replay", async () => {
    const { group, id, token } = await fixture();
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
    const [version] = await db.select().from(contractVersions).where(eq(contractVersions.contractId, id));
    expect(signatures[0].evidence).toMatchObject({
      phone: content.phone,
      fullName: content.clientName,
      documentHash: version.documentHash,
      version: 1,
      consentText: CONSENT,
      status: "signed",
      method: "development_otp",
      iin: content.iin,
      contractType: content.type,
      groupNumber: group.number,
    });
    expect(version.documentHash).toMatch(/^[a-f0-9]{64}$/);
    const [participant] = await db.select().from(profiles).where(eq(profiles.phone, content.phone));
    expect(participant).toBeTruthy();
    const memberships = await db
      .select()
      .from(groupMemberships)
      .where(and(eq(groupMemberships.profileId, participant.id), eq(groupMemberships.groupId, group.id)));
    expect(memberships).toHaveLength(1);
    const accessTokens = await db.select().from(contractAccessTokens).where(eq(contractAccessTokens.contractId, id));
    expect(accessTokens).toHaveLength(1);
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
    const [group] = await db.select().from(groups).where(eq(groups.organizationId, org.id)).limit(1);
    const template = await PDFDocument.create();
    for (let page = 0; page < 10; page++) template.addPage([595.275591, 841.889764]);
    await uploadContractTemplate(actor, org.id, "participant", "expired-template.pdf", Buffer.from(await template.save()));
    const id = await createContract(actor, org.id, {
      type: "participant",
      clientName: content.clientName,
      iin: content.iin,
      phone: content.phone,
      email: content.email,
      address: content.address,
      amount: content.amount,
      groupId: group.id,
    });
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
