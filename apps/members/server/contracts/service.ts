import { developmentDelivery } from "./provider";
import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { contracts, contractVersions, contractOtps, contractSignatures, contractEvents } from "../db/schema";
import { requireAdminOrg } from "../auth/authorize";
import type { Actor } from "../auth/session";
import {
  CONSENT,
  ContractError,
  sha256,
  newToken,
  newOtp,
  otpDigest,
  matchesOtp,
  assertDevelopment,
  effectiveStatus,
  snapshot,
  validateContent,
  type Content,
} from "./core";
export async function createContract(actor: Actor, organizationId: string, content: Content) {
  await requireAdminOrg(actor, organizationId);
  const clean = validateContent(content);
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(contracts)
      .values({ organizationId, createdBy: actor.profileId, content: clean })
      .returning();
    await tx
      .insert(contractEvents)
      .values({ contractId: row.id, action: "draft_created", actorProfileId: actor.profileId });
    return row.id;
  });
}
export async function sendContract(actor: Actor, id: string) {
  const [existing] = await db.select().from(contracts).where(eq(contracts.id, id));
  if (!existing) throw new ContractError("Договор не найден");
  await requireAdminOrg(actor, existing.organizationId);
  const token = newToken();
  await db.transaction(async (tx) => {
    const [row] = await tx.select().from(contracts).where(eq(contracts.id, id)).for("update");
    if (row.status !== "draft") throw new ContractError("Версия уже зафиксирована");
    await tx.insert(contractVersions).values({ contractId: id, ...snapshot(row.content) });
    await tx
      .update(contracts)
      .set({ status: "sent", tokenHash: sha256(token), expiresAt: new Date(Date.now() + 7 * 86400000) })
      .where(eq(contracts.id, id));
    await tx.insert(contractEvents).values({ contractId: id, action: "sent", actorProfileId: actor.profileId });
  });
  return token;
}
export async function publicContract(
  token: string,
  operation: "view" | "otp" | "verify" | "pdf",
  input: { code?: string; consent?: boolean; ip?: string; userAgent?: string } = {},
) {
  if (!/^[a-f0-9]{64}$/.test(token)) throw new ContractError("Ссылка недействительна");
  const result = await db.transaction(async (tx) => {
    const [row] = await tx
      .select()
      .from(contracts)
      .where(eq(contracts.tokenHash, sha256(token)))
      .for("update");
    if (!row) throw new ContractError("Ссылка недействительна");
    const event = (action: string) => tx.insert(contractEvents).values({ contractId: row.id, action });
    if (effectiveStatus(row.status, row.expiresAt) === "expired") {
      if (row.status !== "expired") {
        await tx.update(contracts).set({ status: "expired" }).where(eq(contracts.id, row.id));
        await event("expired");
      }
      return { error: "Срок ссылки истёк" };
    }
    const [version] = await tx.select().from(contractVersions).where(eq(contractVersions.contractId, row.id));
    if (!version) throw new ContractError("Версия не найдена");
    const content: Content = JSON.parse(version.payload);
    if (operation === "pdf") return { pdf: content.pdf };
    if (operation === "view") {
      if (row.status === "sent") {
        await tx.update(contracts).set({ status: "viewed" }).where(eq(contracts.id, row.id));
        await event("viewed");
      }
      return {
        content: { ...content, pdf: content.pdf ? "available" : null },
        status: row.status === "sent" ? "viewed" : row.status,
        hash: version.documentHash,
        snapshotHash: version.snapshotHash,
        version: version.version,
      };
    }
    if (row.status === "signed") return { status: "signed" };
    if (input.consent !== true) throw new ContractError("Подтвердите согласие с условиями");
    const [otp] = await tx.select().from(contractOtps).where(eq(contractOtps.contractId, row.id));
    const context = `${row.id}:${version.id}:${version.snapshotHash}:${content.phone}`;
    if (operation === "otp") {
      assertDevelopment();
      if (otp && (otp.attempts >= 5 || otp.sends >= 5))
        throw new ContractError("Лимит попыток исчерпан. Обратитесь к администратору.");
      if (otp && Date.now() - otp.sentAt.getTime() < 60000) throw new ContractError("Повторите через минуту");
      const code = newOtp();
      const values = {
        digest: otpDigest(code, context),
        expiresAt: new Date(Date.now() + 5 * 60000),
        sentAt: new Date(),
        consumedAt: null,
        sends: (otp?.sends ?? 0) + 1,
      };
      if (otp) await tx.update(contractOtps).set(values).where(eq(contractOtps.id, otp.id));
      else await tx.insert(contractOtps).values({ contractId: row.id, ...values });
      await tx.update(contracts).set({ status: "otp_sent" }).where(eq(contracts.id, row.id));
      await event("otp_sent");
      return { status: "otp_sent", developmentCode: code, contractId: row.id, phone: content.phone };
    }
    if (!otp || otp.consumedAt || otp.expiresAt.getTime() <= Date.now() || otp.attempts >= 5)
      return { error: "Код истёк или лимит попыток исчерпан" };
    if (!matchesOtp(input.code ?? "", context, otp.digest)) {
      await tx
        .update(contractOtps)
        .set({ attempts: otp.attempts + 1 })
        .where(eq(contractOtps.id, otp.id));
      await event("otp_rejected");
      return { error: "Неверный код" };
    }
    // Development transport must never complete a production signature.
    assertDevelopment();
    const signedAt = new Date();
    await tx.insert(contractSignatures).values({
      contractId: row.id,
      versionId: version.id,
      signedAt,
      evidence: {
        phone: content.phone,
        fullName: content.clientName,
        ip: input.ip ?? "unknown",
        userAgent: (input.userAgent ?? "").slice(0, 1024),
        signedAt: signedAt.toISOString(),
        documentHash: version.documentHash,
        snapshotHash: version.snapshotHash,
        version: version.version,
        consentText: CONSENT,
        status: "signed",
        method: "development_otp",
      },
    });
    await tx.update(contractOtps).set({ consumedAt: signedAt }).where(eq(contractOtps.id, otp.id));
    await tx.update(contracts).set({ status: "signed" }).where(eq(contracts.id, row.id));
    await event("signed");
    return { status: "signed" };
  });
  if ("developmentCode" in result) {
    await developmentDelivery.send({
      contractId: result.contractId!,
      phone: result.phone!,
      code: result.developmentCode!,
    });
    return { status: result.status };
  }
  return result;
}
