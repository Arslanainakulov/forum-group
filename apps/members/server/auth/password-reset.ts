import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { db } from "../db/client";
import { passwordResetRequests, profiles, sessions } from "../db/schema";
import { normalizePhone } from "./phone";
import { hashPassword } from "./password";
import { sendPasswordResetCode, TelegramGatewayError, telegramGatewayConfigured, verifyPasswordResetCode } from "./telegram-gateway";

const RESET_TTL_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_HOUR = 5;
const MAX_CODE_ATTEMPTS = 5;

const digest = (value: string) => createHash("sha256").update(value).digest("hex");
const token = () => randomBytes(24).toString("base64url");

export class PasswordResetError extends Error {}

export async function requestPasswordReset(rawPhone: string) {
  const phone = normalizePhone(rawPhone);
  if (!telegramGatewayConfigured()) throw new PasswordResetError("Восстановление через Telegram временно недоступно");
  if (!phone) throw new PasswordResetError("Введите корректный номер телефона");

  const phoneHash = digest(phone);
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const [rate] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(passwordResetRequests)
    .where(and(eq(passwordResetRequests.phoneHash, phoneHash), gt(passwordResetRequests.createdAt, since)));
  if ((rate?.count ?? 0) >= MAX_REQUESTS_PER_HOUR)
    throw new PasswordResetError("Слишком много попыток. Попробуйте позже");

  const [profile] = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(and(eq(profiles.phone, phone), eq(profiles.accessStatus, "active")))
    .limit(1);
  const flowToken = token();
  const [request] = await db.insert(passwordResetRequests).values({
    profileId: profile?.id ?? null,
    phoneHash,
    bindingTokenHash: digest(flowToken),
    expiresAt: new Date(Date.now() + RESET_TTL_MS),
  }).returning({ id: passwordResetRequests.id });

  // Keep the response identical for registered and unknown numbers. This avoids
  // turning password recovery into an account-discovery endpoint and avoids a
  // paid Gateway request for numbers that do not belong to an active account.
  if (profile) {
    try {
      const gatewayRequestId = await sendPasswordResetCode(phone);
      await db.update(passwordResetRequests).set({ gatewayRequestId, updatedAt: new Date() }).where(eq(passwordResetRequests.id, request.id));
    } catch (error) {
      await db.update(passwordResetRequests).set({ consumedAt: new Date(), updatedAt: new Date() }).where(eq(passwordResetRequests.id, request.id));
      if (error instanceof TelegramGatewayError) throw new PasswordResetError(error.message);
      throw error;
    }
  }

  return { flowToken, maskedPhone: maskPhone(phone) };
}

function maskPhone(phone: string) {
  return `${phone.slice(0, 4)} ••• •• ${phone.slice(-2)}`;
}

export async function confirmPasswordResetCode(rawFlowToken: string, rawCode: string) {
  const code = rawCode.replace(/\D/g, "");
  if (!/^[0-9]{4}$/.test(code)) throw new PasswordResetError("Введите четырёхзначный код");
  if (!/^[A-Za-z0-9_-]{32}$/.test(rawFlowToken)) throw new PasswordResetError("Запрос недействителен или истёк");

  const [request] = await db
    .select({
      id: passwordResetRequests.id,
      profileId: passwordResetRequests.profileId,
      gatewayRequestId: passwordResetRequests.gatewayRequestId,
      attempts: passwordResetRequests.attempts,
    })
    .from(passwordResetRequests)
    .where(and(
      eq(passwordResetRequests.bindingTokenHash, digest(rawFlowToken)),
      gt(passwordResetRequests.expiresAt, new Date()),
      isNull(passwordResetRequests.consumedAt),
      isNull(passwordResetRequests.verifiedAt),
    ))
    .limit(1);

  if (!request || request.attempts >= MAX_CODE_ATTEMPTS)
    throw new PasswordResetError("Код недействителен или истёк. Запросите новый");

  if (!request.profileId || !request.gatewayRequestId) {
    await db.update(passwordResetRequests).set({ attempts: request.attempts + 1, updatedAt: new Date() }).where(eq(passwordResetRequests.id, request.id));
    throw new PasswordResetError("Неверный код");
  }

  let status: string | null;
  try {
    status = await verifyPasswordResetCode(request.gatewayRequestId, code);
  } catch (error) {
    if (error instanceof TelegramGatewayError) throw new PasswordResetError(error.message);
    throw error;
  }

  if (status !== "code_valid") {
    const attempts = request.attempts + 1;
    await db.update(passwordResetRequests).set({
      attempts,
      consumedAt: status === "expired" || status === "code_max_attempts_exceeded" || attempts >= MAX_CODE_ATTEMPTS ? new Date() : null,
      updatedAt: new Date(),
    }).where(eq(passwordResetRequests.id, request.id));
    if (status === "expired" || status === "code_max_attempts_exceeded" || attempts >= MAX_CODE_ATTEMPTS)
      throw new PasswordResetError("Код недействителен или истёк. Запросите новый");
    throw new PasswordResetError("Неверный код");
  }

  const resetToken = token();
  const verified = await db.update(passwordResetRequests).set({
    resetTokenHash: digest(resetToken),
    verifiedAt: new Date(),
    updatedAt: new Date(),
  }).where(and(eq(passwordResetRequests.id, request.id), isNull(passwordResetRequests.verifiedAt))).returning({ id: passwordResetRequests.id });
  if (!verified.length) throw new PasswordResetError("Код уже использован");
  return { resetToken };
}

export async function getPasswordResetStatus(rawResetToken: string) {
  if (!/^[A-Za-z0-9_-]{32}$/.test(rawResetToken)) return null;
  const [request] = await db
    .select({ id: passwordResetRequests.id })
    .from(passwordResetRequests)
    .innerJoin(profiles, eq(passwordResetRequests.profileId, profiles.id))
    .where(and(
      eq(passwordResetRequests.resetTokenHash, digest(rawResetToken)),
      eq(profiles.accessStatus, "active"),
      gt(passwordResetRequests.expiresAt, new Date()),
      isNull(passwordResetRequests.consumedAt),
    ))
    .limit(1);
  return request ?? null;
}

export async function completePasswordReset(rawResetToken: string, newPassword: string) {
  const passwordHash = await hashPassword(newPassword);
  return db.transaction(async (tx) => {
    const [request] = await tx
      .select({ id: passwordResetRequests.id, profileId: passwordResetRequests.profileId, expiresAt: passwordResetRequests.expiresAt, consumedAt: passwordResetRequests.consumedAt })
      .from(passwordResetRequests)
      .where(eq(passwordResetRequests.resetTokenHash, digest(rawResetToken)))
      .for("update")
      .limit(1);
    if (!request?.profileId || request.consumedAt || request.expiresAt.getTime() <= Date.now())
      throw new PasswordResetError("Ссылка недействительна или истекла");
    await tx.update(profiles).set({ passwordHash, mustChangePassword: false }).where(and(eq(profiles.id, request.profileId), eq(profiles.accessStatus, "active")));
    await tx.delete(sessions).where(eq(sessions.profileId, request.profileId));
    await tx.update(passwordResetRequests).set({ consumedAt: new Date(), updatedAt: new Date() }).where(eq(passwordResetRequests.id, request.id));
    return request.profileId;
  });
}
