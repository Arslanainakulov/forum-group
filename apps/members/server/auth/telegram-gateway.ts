const GATEWAY_API_ORIGIN = "https://gatewayapi.telegram.org";

type GatewayResponse = {
  ok: boolean;
  result?: {
    request_id: string;
    verification_status?: { status?: string };
  };
  error?: string;
};

export class TelegramGatewayError extends Error {
  constructor(message = "Telegram Gateway временно недоступен") {
    super(message);
  }
}

function accessToken() {
  const value = process.env.TELEGRAM_GATEWAY_ACCESS_TOKEN?.trim();
  if (!value) throw new TelegramGatewayError("Восстановление пароля временно недоступно");
  return value;
}

export function telegramGatewayConfigured() {
  return Boolean(process.env.TELEGRAM_GATEWAY_ACCESS_TOKEN?.trim());
}

async function gatewayRequest(method: string, body: Record<string, unknown>) {
  let response: Response;
  try {
    response = await fetch(`${GATEWAY_API_ORIGIN}/${method}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new TelegramGatewayError();
  }

  let data: GatewayResponse;
  try {
    data = await response.json() as GatewayResponse;
  } catch {
    throw new TelegramGatewayError();
  }

  if (!response.ok || !data.ok || !data.result) {
    throw new TelegramGatewayError();
  }
  return data.result;
}

export async function sendPasswordResetCode(phone: string) {
  const result = await gatewayRequest("sendVerificationMessage", {
    phone_number: phone,
    code_length: 4,
    ttl: 600,
  });
  if (!result.request_id) throw new TelegramGatewayError();
  return result.request_id;
}

export async function verifyPasswordResetCode(requestId: string, code: string) {
  const result = await gatewayRequest("checkVerificationStatus", {
    request_id: requestId,
    code,
  });
  return result.verification_status?.status ?? null;
}
