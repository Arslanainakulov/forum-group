import { afterAll, beforeEach } from "vitest";
import { queryClient } from "../server/db/client";

beforeEach(() => {
  // Keep the default contracts tests in the development-delivery mode even
  // when a developer has configured the real Telegram bot in .env.local.
  // Tests that exercise Telegram opt in explicitly with vi.stubEnv().
  delete process.env.TELEGRAM_BOT_TOKEN;
  delete process.env.TELEGRAM_BOT_USERNAME;
  delete process.env.TELEGRAM_GATEWAY_ACCESS_TOKEN;
  delete process.env.TELEGRAM_WEBHOOK_SECRET;
});

afterAll(async () => {
  await queryClient.end();
});
