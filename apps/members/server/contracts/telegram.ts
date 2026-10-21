import { and, desc, eq, gt } from "drizzle-orm";
import { normalizePhone } from "../auth/phone";
import { handlePasswordResetContact, startTelegramPasswordReset } from "../auth/password-reset";
import { db } from "../db/client";
import { contractEvents, contracts, contractTelegramBindings } from "../db/schema";
import { ContractError, effectiveStatus, newToken, sha256, type Content } from "./core";
import { telegramConfiguration, telegramSendMessage } from "./provider";

type TelegramMessage = {
  text?: string;
  chat?: { id?: number | string };
  from?: { id?: number | string };
  contact?: { phone_number?: string; user_id?: number | string };
};

export type TelegramUpdate = { message?: TelegramMessage };

function assertContractToken(token: string) {
  if (!/^[a-f0-9]{64}$/.test(token)) throw new ContractError("Ссылка недействительна");
}

export async function createTelegramBinding(contractToken: string) {
  assertContractToken(contractToken);
  const configuration = telegramConfiguration();
  if (!configuration) throw new ContractError("Telegram-бот ещё не настроен");
  const bindingToken = newToken();
  const now = new Date();
  await db.transaction(async (tx) => {
    const [contract] = await tx
      .select({ id: contracts.id, status: contracts.status, expiresAt: contracts.expiresAt })
      .from(contracts)
      .where(eq(contracts.tokenHash, sha256(contractToken)))
      .for("update")
      .limit(1);
    if (!contract) throw new ContractError("Ссылка недействительна");
    if (effectiveStatus(contract.status, contract.expiresAt) === "expired")
      throw new ContractError("Срок ссылки истёк");
    if (contract.status === "signed") throw new ContractError("Договор уже подписан");
    await tx
      .insert(contractTelegramBindings)
      .values({
        contractId: contract.id,
        tokenHash: sha256(bindingToken),
        expiresAt: new Date(now.getTime() + 15 * 60000),
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: contractTelegramBindings.contractId,
        set: {
          tokenHash: sha256(bindingToken),
          telegramUserId: null,
          chatId: null,
          verifiedPhone: null,
          verifiedAt: null,
          expiresAt: new Date(now.getTime() + 15 * 60000),
          updatedAt: now,
        },
      });
    await tx.insert(contractEvents).values({ contractId: contract.id, action: "telegram_link_created" });
  });
  return { botUrl: `https://t.me/${configuration.username}?start=${bindingToken}` };
}

export async function telegramBindingStatus(contractToken: string) {
  assertContractToken(contractToken);
  const [row] = await db
    .select({ verifiedAt: contractTelegramBindings.verifiedAt, expiresAt: contractTelegramBindings.expiresAt })
    .from(contracts)
    .leftJoin(contractTelegramBindings, eq(contractTelegramBindings.contractId, contracts.id))
    .where(eq(contracts.tokenHash, sha256(contractToken)))
    .limit(1);
  if (!row) throw new ContractError("Ссылка недействительна");
  if (row.verifiedAt) return { telegramStatus: "verified" as const };
  if (row.expiresAt && row.expiresAt.getTime() <= Date.now()) return { telegramStatus: "expired" as const };
  return { telegramStatus: row.expiresAt ? ("pending" as const) : ("none" as const) };
}

export async function handleTelegramUpdate(update: TelegramUpdate) {
  const message = update.message;
  const chatId = message?.chat?.id == null ? "" : String(message.chat.id);
  const telegramUserId = message?.from?.id == null ? "" : String(message.from.id);
  if (!message || !chatId || !telegramUserId) return;

  const passwordResetStart = message.text?.match(/^\/start(?:@\w+)?\s+pw_([A-Za-z0-9_-]{32})$/);
  if (passwordResetStart) {
    await startTelegramPasswordReset(passwordResetStart[1], chatId, telegramUserId);
    return;
  }

  const start = message.text?.match(/^\/start(?:@\w+)?\s+([a-f0-9]{64})$/i);
  if (start) {
    const [binding] = await db
      .select({ id: contractTelegramBindings.id, contractId: contractTelegramBindings.contractId })
      .from(contractTelegramBindings)
      .where(
        and(
          eq(contractTelegramBindings.tokenHash, sha256(start[1].toLowerCase())),
          gt(contractTelegramBindings.expiresAt, new Date()),
        ),
      )
      .limit(1);
    if (!binding) {
      await telegramSendMessage(chatId, "Ссылка привязки недействительна или истекла. Вернитесь к договору и получите новую ссылку.");
      return;
    }
    await db.transaction(async (tx) => {
      await tx
        .update(contractTelegramBindings)
        .set({ telegramUserId, chatId, updatedAt: new Date() })
        .where(eq(contractTelegramBindings.id, binding.id));
      await tx.insert(contractEvents).values({ contractId: binding.contractId, action: "telegram_started" });
    });
    await telegramSendMessage(chatId, "Для подтверждения договора поделитесь номером телефона.", {
      keyboard: [[{ text: "Поделиться номером телефона", request_contact: true }]],
      resize_keyboard: true,
      one_time_keyboard: true,
    });
    return;
  }

  if (message.text === "/start" || message.text === "/help") {
    await telegramSendMessage(
      chatId,
      "Откройте персональную ссылку Telegram на странице договора или восстановления пароля.",
    );
    return;
  }

  if (!message.contact?.phone_number) return;
  if (message.contact.user_id == null || String(message.contact.user_id) !== telegramUserId) {
    await telegramSendMessage(chatId, "Отправьте свой номер кнопкой «Поделиться номером телефона».");
    return;
  }

  if (await handlePasswordResetContact(chatId, telegramUserId, message.contact.phone_number)) return;

  const [binding] = await db
    .select({
      id: contractTelegramBindings.id,
      contractId: contractTelegramBindings.contractId,
      content: contracts.content,
    })
    .from(contractTelegramBindings)
    .innerJoin(contracts, eq(contractTelegramBindings.contractId, contracts.id))
    .where(
      and(
        eq(contractTelegramBindings.chatId, chatId),
        eq(contractTelegramBindings.telegramUserId, telegramUserId),
        gt(contractTelegramBindings.expiresAt, new Date()),
      ),
    )
    .orderBy(desc(contractTelegramBindings.updatedAt))
    .limit(1);
  if (!binding) {
    await telegramSendMessage(chatId, "Сначала откройте Telegram по кнопке на странице договора.");
    return;
  }
  const sharedPhone = normalizePhone(message.contact.phone_number);
  const contractPhone = normalizePhone((binding.content as Content).phone);
  if (!sharedPhone || sharedPhone !== contractPhone) {
    await db.insert(contractEvents).values({ contractId: binding.contractId, action: "telegram_phone_rejected" });
    await telegramSendMessage(chatId, "Этот номер не совпадает с телефоном в договоре. Обратитесь к администратору.", {
      remove_keyboard: true,
    });
    return;
  }
  await db.transaction(async (tx) => {
    await tx
      .update(contractTelegramBindings)
      .set({ verifiedPhone: sharedPhone, verifiedAt: new Date(), updatedAt: new Date() })
      .where(eq(contractTelegramBindings.id, binding.id));
    await tx.insert(contractEvents).values({ contractId: binding.contractId, action: "telegram_verified" });
  });
  await telegramSendMessage(
    chatId,
    "Телефон подтверждён. Вернитесь на страницу договора и запросите код.",
    { remove_keyboard: true },
  );
}
