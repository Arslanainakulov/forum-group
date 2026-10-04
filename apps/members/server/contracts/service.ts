import { developmentDelivery, telegramConfiguration, telegramDelivery } from "./provider";
import { and, desc, eq, max, sql } from "drizzle-orm";
import { fillParticipantTemplate } from "./template-pdf";
import { PDFDocument } from "pdf-lib";
import { db } from "../db/client";
import {
  contracts,
  contractAccessTokens,
  contractVersions,
  contractOtps,
  contractSignatures,
  contractEvents,
  contractTemplates,
  contractTelegramBindings,
  profiles,
  groups,
  groupMemberships,
  cycles,
  cycleEnrollments,
} from "../db/schema";
import { requireAdminOrg } from "../auth/authorize";
import type { Actor } from "../auth/session";
import {
  CONSENT,
  ContractError,
  CONTRACT_TYPE_LABELS,
  sha256,
  newToken,
  newOtp,
  otpDigest,
  matchesOtp,
  assertDevelopment,
  effectiveStatus,
  snapshot,
  validateContent,
  normalizeContractPhone,
  normalizeContractAmount,
  formatContractAmount,
  type ContractInput,
  type Content,
} from "./core";

function splitPayments(amount: string) {
  if (!/^\d{1,15}(\.\d{1,2})?$/.test(amount)) throw new ContractError("Укажите корректную сумму");
  const [whole, fraction = ""] = amount.split(".");
  const total = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  const first = (total * 50n) / 100n;
  const second = (total * 25n) / 100n;
  const third = total - first - second;
  const format = (value: bigint) =>
    value % 100n === 0n ? String(value / 100n) : `${value / 100n}.${String(value % 100n).padStart(2, "0")}`;
  return { amount: format(total), firstPayment: format(first), secondPayment: format(second), thirdPayment: format(third) };
}

export async function uploadContractTemplate(
  actor: Actor,
  organizationId: string,
  type: keyof typeof CONTRACT_TYPE_LABELS,
  name: string,
  pdf: Buffer,
) {
  await requireAdminOrg(actor, organizationId);
  if (!Object.hasOwn(CONTRACT_TYPE_LABELS, type)) throw new ContractError("Неизвестный вид договора");
  if (!pdf.subarray(0, 5).equals(Buffer.from("%PDF-")) || pdf.length > 5 * 1024 * 1024)
    throw new ContractError("Нужен PDF размером до 5 МБ");
  try {
    const document = await PDFDocument.load(pdf);
    if (document.getPageCount() !== 10) throw new ContractError("Шаблон договора должен содержать 10 страниц");
  } catch (error) {
    if (error instanceof ContractError) throw error;
    throw new ContractError("Не удалось прочитать PDF-шаблон. Загрузите корректный PDF-документ");
  }
  return db.transaction(async (tx) => {
    // Version allocation must stay serial when two admins (or parallel test
    // workers) upload the same contract type at the same time.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${organizationId}), hashtext(${type}))`);
    const [{ value }] = await tx
      .select({ value: max(contractTemplates.version) })
      .from(contractTemplates)
      .where(and(eq(contractTemplates.organizationId, organizationId), eq(contractTemplates.type, type)));
    const [row] = await tx
      .insert(contractTemplates)
      .values({
        organizationId,
        type,
        name: name.trim() || `${CONTRACT_TYPE_LABELS[type]}.pdf`,
        pdf: pdf.toString("base64"),
        documentHash: sha256(pdf),
        version: (value ?? 0) + 1,
        uploadedBy: actor.profileId,
      })
      .returning({ id: contractTemplates.id, version: contractTemplates.version });
    return row;
  });
}

export async function createContract(actor: Actor, organizationId: string, content: ContractInput) {
  await requireAdminOrg(actor, organizationId);
  return db.transaction(async (tx) => {
    const [group] = await tx
      .select({ id: groups.id, number: groups.number, name: groups.name })
      .from(groups)
      .where(and(eq(groups.id, content.groupId), eq(groups.organizationId, organizationId)))
      .for("update")
      .limit(1);
    if (!group) throw new ContractError("Выбранная группа не найдена");
    if (content.creationKey) {
      if (!/^[a-f0-9-]{36}$/i.test(content.creationKey)) throw new ContractError("Повторите создание договора");
      const [existing] = await tx
        .select({ id: contracts.id })
        .from(contracts)
        .where(
          and(
            eq(contracts.organizationId, organizationId),
            eq(contracts.createdBy, actor.profileId),
            eq(contracts.groupId, group.id),
            sql`${contracts.content}->>'creationKey' = ${content.creationKey}`,
          ),
        )
        .limit(1);
      if (existing) return existing.id;
    }
    const [template] = await tx
      .select()
      .from(contractTemplates)
      .where(and(eq(contractTemplates.organizationId, organizationId), eq(contractTemplates.type, content.type)))
      .orderBy(desc(contractTemplates.version))
      .limit(1);
    if (!template) throw new ContractError("Сначала загрузите шаблон выбранного вида договора");
    const [{ value }] = await tx
      .select({ value: max(contracts.sequenceNumber) })
      .from(contracts)
      .where(eq(contracts.groupId, group.id));
    const sequenceNumber = (value ?? 0) + 1;
    const number = `${group.number}-${sequenceNumber}`;
    const phone = normalizeContractPhone(content.phone);
    const payments = splitPayments(normalizeContractAmount(content.amount));
    const pdf = await fillParticipantTemplate(Buffer.from(template.pdf, "base64"), {
      number,
      clientName: content.clientName.trim(),
      iin: content.iin.replace(/\s/g, ""),
      phone,
      email: content.email.trim(),
      address: content.address.trim(),
      amount: formatContractAmount(payments.amount),
      firstPayment: formatContractAmount(payments.firstPayment),
      secondPayment: formatContractAmount(payments.secondPayment),
      thirdPayment: formatContractAmount(payments.thirdPayment),
    });
    const clean = validateContent({
      ...content,
      ...payments,
      phone,
      title: CONTRACT_TYPE_LABELS[content.type],
      number,
      text: "",
      pdf: pdf.toString("base64"),
      groupNumber: group.number,
      groupName: group.name,
      templateId: template.id,
      templateVersion: template.version,
      templateHash: template.documentHash,
    });
    const [row] = await tx
      .insert(contracts)
      .values({
        organizationId,
        groupId: group.id,
        templateId: template.id,
        sequenceNumber,
        createdBy: actor.profileId,
        content: clean,
      })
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
        telegramAvailable: Boolean(telegramConfiguration()),
      };
    }
    if (row.status === "signed") return { status: "signed" };
    if (input.consent !== true) throw new ContractError("Подтвердите согласие с условиями");
    const [otp] = await tx.select().from(contractOtps).where(eq(contractOtps.contractId, row.id));
    const context = `${row.id}:${version.id}:${version.snapshotHash}:${content.phone}`;
    if (operation === "otp") {
      const telegram = telegramConfiguration();
      const [binding] = telegram
        ? await tx
            .select({ chatId: contractTelegramBindings.chatId, verifiedAt: contractTelegramBindings.verifiedAt })
            .from(contractTelegramBindings)
            .where(eq(contractTelegramBindings.contractId, row.id))
            .limit(1)
        : [];
      if (telegram && (!binding?.chatId || !binding.verifiedAt))
        throw new ContractError("Сначала подтвердите телефон через Telegram");
      if (!telegram) assertDevelopment();
      const deliveryChannel = telegram ? "telegram" : "development";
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
        deliveryChannel,
      };
      if (otp) await tx.update(contractOtps).set(values).where(eq(contractOtps.id, otp.id));
      else await tx.insert(contractOtps).values({ contractId: row.id, ...values });
      await tx.update(contracts).set({ status: "otp_sent" }).where(eq(contracts.id, row.id));
      await event("otp_sent");
      return {
        status: "otp_sent",
        deliveryCode: code,
        deliveryChannel,
        telegramChatId: binding?.chatId ?? undefined,
        contractId: row.id,
        phone: content.phone,
      };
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
    // A code printed to a development log must never complete a production signature.
    if (otp.deliveryChannel === "development") assertDevelopment();
    const [verifiedTelegram] =
      otp.deliveryChannel === "telegram"
        ? await tx
            .select({
              telegramUserId: contractTelegramBindings.telegramUserId,
              verifiedPhone: contractTelegramBindings.verifiedPhone,
            })
            .from(contractTelegramBindings)
            .where(eq(contractTelegramBindings.contractId, row.id))
            .limit(1)
        : [];
    const signedAt = new Date();
    let [profile] = await tx.select().from(profiles).where(eq(profiles.phone, content.phone)).limit(1);
    let participantCreated = false;
    if (!profile) {
      const requestedEmail = content.email.trim().toLowerCase();
      const [emailOwner] = requestedEmail
        ? await tx.select({ id: profiles.id }).from(profiles).where(eq(profiles.email, requestedEmail)).limit(1)
        : [];
      [profile] = await tx
        .insert(profiles)
        .values({
          fullName: content.clientName,
          email: emailOwner
            ? `contract-${row.id}@no-email.forumgroups.kz`
            : requestedEmail || `contract-${row.id}@no-email.forumgroups.kz`,
          phone: content.phone,
          passwordHash: null,
          mustChangePassword: true,
          accessStatus: "active",
        })
        .returning();
      participantCreated = true;
    }
    let [membership] = await tx
      .select()
      .from(groupMemberships)
      .where(
        and(
          eq(groupMemberships.groupId, row.groupId),
          eq(groupMemberships.profileId, profile.id),
          eq(groupMemberships.role, "participant"),
        ),
      )
      .limit(1);
    if (!membership) {
      [membership] = await tx
        .insert(groupMemberships)
        .values({ groupId: row.groupId, profileId: profile.id, role: "participant", status: "active" })
        .returning();
      participantCreated = true;
    } else if (membership.status !== "active") {
      [membership] = await tx
        .update(groupMemberships)
        .set({ status: "active" })
        .where(eq(groupMemberships.id, membership.id))
        .returning();
    }
    const [activeCycle] = await tx
      .select({ id: cycles.id })
      .from(cycles)
      .where(and(eq(cycles.groupId, row.groupId), eq(cycles.status, "active")))
      .limit(1);
    if (activeCycle) {
      await tx
        .insert(cycleEnrollments)
        .values({ cycleId: activeCycle.id, groupMembershipId: membership.id, status: "active" })
        .onConflictDoUpdate({
          target: [cycleEnrollments.cycleId, cycleEnrollments.groupMembershipId],
          set: { status: "active" },
        });
    }
    await tx.insert(contractSignatures).values({
      contractId: row.id,
      versionId: version.id,
      signedAt,
      evidence: {
        phone: content.phone,
        fullName: content.clientName,
        iin: content.iin,
        contractType: content.type,
        groupId: content.groupId,
        groupNumber: content.groupNumber,
        groupName: content.groupName,
        ip: input.ip ?? "unknown",
        userAgent: (input.userAgent ?? "").slice(0, 1024),
        signedAt: signedAt.toISOString(),
        documentHash: version.documentHash,
        snapshotHash: version.snapshotHash,
        version: version.version,
        consentText: CONSENT,
        status: "signed",
        method: otp.deliveryChannel === "telegram" ? "telegram_otp" : "development_otp",
        telegramUserId: verifiedTelegram?.telegramUserId ?? null,
        telegramVerifiedPhone: verifiedTelegram?.verifiedPhone ?? null,
      },
    });
    await tx.update(contractOtps).set({ consumedAt: signedAt }).where(eq(contractOtps.id, otp.id));
    await tx.update(contracts).set({ status: "signed" }).where(eq(contracts.id, row.id));
    await event("signed");
    if (participantCreated) await event("participant_provisioned");
    const accessToken = newToken();
    await tx.insert(contractAccessTokens).values({
      contractId: row.id,
      profileId: profile.id,
      tokenHash: sha256(accessToken),
      expiresAt: new Date(Date.now() + 10 * 60000),
    });
    await event("cabinet_access_issued");
    return { status: "signed", accessToken };
  });
  if ("deliveryCode" in result) {
    try {
      const delivery = result.deliveryChannel === "telegram" ? telegramDelivery : developmentDelivery;
      await delivery.send({
        contractId: result.contractId!,
        phone: result.phone!,
        code: result.deliveryCode!,
        chatId: result.telegramChatId,
      });
    } catch {
      await db.transaction(async (tx) => {
        await tx
          .update(contractOtps)
          .set({ sentAt: new Date(0) })
          .where(eq(contractOtps.contractId, result.contractId!));
        await tx.insert(contractEvents).values({ contractId: result.contractId!, action: "otp_delivery_failed" });
      });
      throw new ContractError("Не удалось отправить код. Повторите попытку.");
    }
    return { status: result.status };
  }
  if ("accessToken" in result) {
    const origin = process.env.MEMBERS_APP_ORIGIN ?? (process.env.NODE_ENV === "development" ? "http://localhost:3001" : "https://app.theboard.kz");
    return {
      status: result.status,
      cabinetUrl: origin
        ? `${origin.replace(/\/$/, "")}/contracts/access/${encodeURIComponent(result.accessToken!)}`
        : undefined,
    };
  }
  return result;
}
