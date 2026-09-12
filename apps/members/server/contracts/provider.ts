import { assertDevelopment } from "./core";

// Replace the adapter explicitly when real SMS delivery is implemented.
// Phone and version binding belong to the domain service, never to browser input.
export interface OtpDelivery {
  send(input: { contractId: string; phone: string; code: string; chatId?: string }): Promise<void>;
}

export const developmentDelivery: OtpDelivery = {
  async send({ contractId, code }) {
    assertDevelopment();
    console.info(`[contracts development OTP] contract=${contractId} code=${code}`);
  },
};

export function telegramConfiguration() {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const username = process.env.TELEGRAM_BOT_USERNAME?.trim().replace(/^@/, "");
  return token && username ? { token, username } : null;
}

export async function telegramSendMessage(
  chatId: string,
  text: string,
  replyMarkup?: Record<string, unknown>,
) {
  const configuration = telegramConfiguration();
  if (!configuration) throw new Error("Telegram-бот не настроен");
  const response = await fetch(`https://api.telegram.org/bot${configuration.token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, ...(replyMarkup ? { reply_markup: replyMarkup } : {}) }),
    signal: AbortSignal.timeout(10000),
  });
  const result = (await response.json().catch(() => null)) as { ok?: boolean; description?: string } | null;
  if (!response.ok || result?.ok !== true) throw new Error(result?.description ?? "Telegram не принял сообщение");
}

export const telegramDelivery: OtpDelivery = {
  async send({ chatId, code }) {
    if (!chatId) throw new Error("Telegram не привязан к договору");
    await telegramSendMessage(
      chatId,
      `Код подтверждения договора: ${code}\n\nНикому не сообщайте этот код. Он действует 5 минут.`,
    );
  },
};
