import { createHash, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { handleTelegramUpdate, type TelegramUpdate } from "../../../../server/contracts/telegram";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function webhookSecretMatches(received: string | null) {
  if (!received) return false;
  const configured = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const derived = botToken
    ? createHash("sha256").update(`telegram-webhook:${botToken}`).digest("hex")
    : undefined;
  return [configured, derived].some((candidate) => {
    if (!candidate || candidate.length !== received.length) return false;
    return timingSafeEqual(Buffer.from(candidate), Buffer.from(received));
  });
}

export async function POST(request: NextRequest) {
  if (!webhookSecretMatches(request.headers.get("x-telegram-bot-api-secret-token")))
    return NextResponse.json({ ok: false }, { status: 403 });
  try {
    const body = await request.text();
    if (body.length > 65536) return NextResponse.json({ ok: false }, { status: 413 });
    await handleTelegramUpdate(JSON.parse(body) as TelegramUpdate);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
