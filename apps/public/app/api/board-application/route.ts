import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

function valid(value: unknown, max: number) {
  return typeof value === "string" && value.trim().length > 0 && value.trim().length <= max;
}

export async function POST(request: NextRequest) {
  if (Number(request.headers.get("content-length") || 0) > 4096) return NextResponse.json({ error: "too_large" }, { status: 413 });
  let data: Record<string, unknown>;
  try {
    data = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  if (data.website) return NextResponse.json({ ok: true });
  if (!valid(data.name, 100) || !valid(data.business, 150) || !valid(data.contact, 100) || (data.question && (typeof data.question !== "string" || data.question.length > 300)) || data.consent !== "yes") {
    return NextResponse.json({ error: "invalid_fields" }, { status: 400 });
  }

  const { TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, RESEND_API_KEY, APPLICATION_EMAIL_FROM, APPLICATION_EMAIL_TO, UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN } = process.env;
  if (![TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, RESEND_API_KEY, APPLICATION_EMAIL_FROM, APPLICATION_EMAIL_TO, UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN].every(Boolean)) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const key = `board-application:${createHash("sha256").update(ip).digest("hex")}`;
  const limit = await fetch(UPSTASH_REDIS_REST_URL!, {
    method: "POST",
    headers: { Authorization: `Bearer ${UPSTASH_REDIS_REST_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(["SET", key, "1", "EX", "60", "NX"]),
    cache: "no-store",
  }).then((response) => response.ok ? response.json() : null).catch(() => null);
  if (!limit) return NextResponse.json({ error: "rate_limit_unavailable" }, { status: 503 });
  if (limit.result !== "OK") return NextResponse.json({ error: "too_many_requests" }, { status: 429 });

  const name = (data.name as string).trim();
  const business = (data.business as string).trim();
  const contact = (data.contact as string).trim();
  const question = typeof data.question === "string" ? data.question.trim() : "";
  const message = `Новая заявка в Совет Директоров\nИмя: ${name}\nБизнес / сфера: ${business}\nКонтакт: ${contact}\nВопрос: ${question || "—"}`;
  const [telegram, email] = await Promise.all([
    fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text: message }) }),
    fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: APPLICATION_EMAIL_FROM, to: [APPLICATION_EMAIL_TO], subject: "Заявка в Совет Директоров", text: message }) }),
  ]).catch(() => [null, null]);
  if (!telegram?.ok || !email?.ok) return NextResponse.json({ error: "delivery_failed" }, { status: 502 });
  return NextResponse.json({ ok: true });
}
