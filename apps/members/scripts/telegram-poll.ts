import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

async function main() {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) throw new Error("Добавьте TELEGRAM_BOT_TOKEN в apps/members/.env.local");
  const { handleTelegramUpdate } = await import("../server/contracts/telegram");
  let offset = 0;
  console.info("Telegram-бот запущен в режиме локальной проверки. Для остановки нажмите Ctrl+C.");
  while (true) {
    const response = await fetch(`https://api.telegram.org/bot${token}/getUpdates`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ offset, timeout: 25, allowed_updates: ["message"] }),
      signal: AbortSignal.timeout(30000),
    });
    const body = (await response.json()) as {
      ok?: boolean;
      result?: Array<{ update_id: number; message?: unknown }>;
      description?: string;
    };
    if (!response.ok || !body.ok) throw new Error(body.description ?? "Telegram не вернул обновления");
    for (const update of body.result ?? []) {
      offset = Math.max(offset, update.update_id + 1);
      await handleTelegramUpdate(update as Parameters<typeof handleTelegramUpdate>[0]);
    }
  }
}

void main();
