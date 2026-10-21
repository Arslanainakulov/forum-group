import { createHash, randomBytes } from "node:crypto";
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { db } from "../db/client";
import { passwordResetRequests, profiles, sessions } from "../db/schema";
import { telegramConfiguration, telegramSendMessage } from "../contracts/provider";
import { normalizePhone } from "./phone";
import { hashPassword } from "./password";

const RESET_TTL_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_HOUR = 5;
const MAX_CONTACT_ATTEMPTS = 5;

const digest = (value: string) => createHash("sha256").update(value).digest("hex");
const token = () => randomBytes(24).toString("base64url");

export class PasswordResetError extends Error {}

export async function requestPasswordReset(rawPhone: string) {
  const phone = normalizePhone(rawPhone);
  const configuration = telegramConfiguration();
  if (!configuration) throw new PasswordResetError("Восстановление через Telegram временно недоступно");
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
  const bindingToken = token();
  await db.insert(passwordResetRequests).values({
    profileId: profile?.id ?? null,
    phoneHash,
    bindingTokenHash: digest(bindingToken),
    expiresAt: new Date(Date.now() + RESET_TTL_MS),
  });
  return { botUrl: `https://t.me/${configuration.username}?start=pw_${bindingToken}` };
}

export async function startTelegramPasswordReset(rawBindingToken: string, chatId: string, telegramUserId: string) {
  const [request] = await db
    .select({ id: passwordResetRequests.id })
    .from(passwordResetRequests)
    .where(and(
      eq(passwordResetRequests.bindingTokenHash, digest(rawBindingToken)),
      gt(passwordResetRequests.expiresAt, new Date()),
      isNull(passwordResetRequests.consumedAt),
    ))
    .limit(1);
  if (!request) {
    await telegramSendMessage(chatId, "Ссылка восстановления недействительна или истекла. Запросите новую на странице входа.");
    return;
  }
  await db.update(passwordResetRequests).set({ chatId, telegramUserId, updatedAt: new Date() }).where(eq(passwordResetRequests.id, request.id));
  await telegramSendMessage(chatId, "Остался один шаг: подтвердите номер телефона аккаунта.", {
    keyboard: [[{ text: "Подтвердить номер", request_contact: true }]],
    resize_keyboard: true,
    one_time_keyboard: true,
  });
}

/** Returns true when the contact belonged to an active password-reset flow. */
export async function handlePasswordResetContact(chatId: string, telegramUserId: string, rawPhone: string) {
  const [request] = await db
    .select({
      id: passwordResetRequests.id,
      profileId: passwordResetRequests.profileId,
      phoneHash: passwordResetRequests.phoneHash,
      attempts: passwordResetRequests.attempts,
    })
    .from(passwordResetRequests)
    .where(and(
      eq(passwordResetRequests.chatId, chatId),
      eq(passwordResetRequests.telegramUserId, telegramUserId),
      gt(passwordResetRequests.expiresAt, new Date()),
      isNull(passwordResetRequests.consumedAt),
      isNull(passwordResetRequests.verifiedAt),
    ))
    .orderBy(desc(passwordResetRequests.updatedAt))
    .limit(1);
  if (!request) return false;

  const phone = normalizePhone(rawPhone);
  if (!phone || digest(phone) !== request.phoneHash || request.attempts >= MAX_CONTACT_ATTEMPTS) {
    await db.update(passwordResetRequests).set({ attempts: request.attempts + 1, updatedAt: new Date() }).where(eq(passwordResetRequests.id, request.id));
    await telegramSendMessage(chatId, "Этот номер не совпадает с номером аккаунта. Запросите новую ссылку или обратитесь к администратору.", { remove_keyboard: true });
    return true;
  }

  // Unknown and registered numbers produce the same web response, so the form
  // cannot be used to discover which phone numbers have an account.
  if (!request.profileId) {
    await db.update(passwordResetRequests).set({ verifiedAt: new Date(), consumedAt: new Date(), updatedAt: new Date() }).where(eq(passwordResetRequests.id, request.id));
    await telegramSendMessage(chatId, "Не удалось продолжить восстановление. Проверьте номер на странице входа или обратитесь к администратору.", { remove_keyboard: true });
    return true;
  }

  const resetToken = token();
  await db.update(passwordResetRequests).set({ resetTokenHash: digest(resetToken), verifiedAt: new Date(), updatedAt: new Date() }).where(eq(passwordResetRequests.id, request.id));
  const origin = (process.env.MEMBERS_APP_ORIGIN?.trim() || "https://app.theboard.kz").replace(/\/$/, "");
  const resetUrl = `${origin}/reset-password/${resetToken}`;
  await telegramSendMessage(chatId, "Номер подтверждён. Нажмите кнопку, чтобы установить новый пароль.", {
    inline_keyboard: [[{ text: "Установить новый пароль", url: resetUrl }]],
  });
  return true;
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
