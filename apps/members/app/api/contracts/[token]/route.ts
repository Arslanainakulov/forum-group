import { NextRequest, NextResponse } from "next/server";
import { publicContract } from "../../../../server/contracts/service";
import { ContractError } from "../../../../server/contracts/core";
import { createTelegramBinding, telegramBindingStatus } from "../../../../server/contracts/telegram";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
};
export async function GET(request: NextRequest, { params }: { params: { token: string } }) {
  try {
    const result = await publicContract(params.token, request.nextUrl.searchParams.get("pdf") === "1" ? "pdf" : "view");
    if ("error" in result) return NextResponse.json(result, { status: 410, headers });
    if ("pdf" in result) {
      if (!result.pdf) return new NextResponse("Not found", { status: 404, headers });
      return new NextResponse(new Uint8Array(Buffer.from(result.pdf, "base64")), {
        headers: {
          ...headers,
          "Content-Type": "application/pdf",
          "Content-Disposition": 'attachment; filename="contract.pdf"',
        },
      });
    }
    return NextResponse.json(result, { headers });
  } catch {
    return NextResponse.json({ error: "Договор недоступен" }, { status: 404, headers });
  }
}
export async function POST(request: NextRequest, { params }: { params: { token: string } }) {
  const origin = process.env.CONTRACTS_PUBLIC_ORIGIN;
  if (!origin || request.headers.get("origin") !== new URL(origin).origin)
    return NextResponse.json({ error: "Недопустимый источник запроса" }, { status: 403, headers });
  try {
    const body = await request.text();
    if (body.length > 2048) throw new Error("Запрос слишком большой");
    const input = JSON.parse(body);
    if (!["otp", "verify", "telegram_link", "telegram_status"].includes(input.action))
      throw new Error("Неизвестная операция");
    if (input.action === "telegram_link" && input.consent !== true)
      throw new ContractError("Подтвердите согласие с условиями");
    if (input.action === "telegram_link")
      return NextResponse.json(await createTelegramBinding(params.token), { headers });
    if (input.action === "telegram_status")
      return NextResponse.json(await telegramBindingStatus(params.token), { headers });
    // Vercel overwrites x-vercel-forwarded-for. Never trust arbitrary x-forwarded-for.
    const ip =
      process.env.VERCEL === "1"
        ? (request.headers.get("x-vercel-forwarded-for") ?? "unknown")
        : process.env.NODE_ENV === "development"
          ? "127.0.0.1"
          : "unknown";
    const result = await publicContract(params.token, input.action as "otp" | "verify", {
      code: typeof input.code === "string" ? input.code : "",
      consent: input.consent === true,
      ip,
      userAgent: request.headers.get("user-agent") ?? "",
    });
    return NextResponse.json(result, { status: "error" in result ? 400 : 200, headers });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof ContractError ? e.message : "Не удалось выполнить операцию" },
      { status: 400, headers },
    );
  }
}
