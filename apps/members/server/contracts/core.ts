import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
export class ContractError extends Error {}
export const CONSENT = "Я ознакомился и принимаю условия договора";
export const CONTRACT_TYPE_LABELS = {
  participant: "Договор участника",
  addendum: "Дополнительное соглашение",
  other: "Другой договор",
} as const;
export type ContractType = keyof typeof CONTRACT_TYPE_LABELS;
export const CONTRACT_STATUS_LABELS: Record<string, string> = {
  draft: "Создан, готов к отправке",
  sent: "Отправлен",
  viewed: "Просмотрен",
  otp_sent: "Код отправлен",
  signed: "Подписан",
  expired: "Истёк",
};
export const CONTRACT_EVENT_LABELS: Record<string, string> = {
  draft_created: "Договор создан",
  sent: "Версия зафиксирована и отправлена",
  viewed: "Договор открыт участником",
  otp_sent: "Код подтверждения отправлен",
  otp_rejected: "Введён неверный код",
  otp_delivery_failed: "Не удалось доставить код",
  telegram_link_created: "Создана ссылка привязки Telegram",
  telegram_started: "Участник открыл Telegram-бота",
  telegram_phone_rejected: "Номер Telegram не совпал с договором",
  telegram_verified: "Телефон подтверждён через Telegram",
  signed: "Договор подписан",
  participant_provisioned: "Участник добавлен в группу",
  cabinet_access_issued: "Создан одноразовый вход в кабинет",
  cabinet_accessed: "Участник вошёл в кабинет",
  expired: "Срок ссылки истёк",
};
export const sha256 = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");
export const newToken = () => randomBytes(32).toString("hex");
export const newOtp = () => String(randomInt(100000, 1000000));
export function otpDigest(code: string, context: string) {
  const secret = process.env.CONTRACTS_OTP_SECRET;
  if (!secret || secret.length < 32)
    throw new ContractError("Секрет SMS-кодов должен содержать не менее 32 символов");
  return createHmac("sha256", secret).update(`${context}:${code}`).digest("hex");
}
export function matchesOtp(code: string, context: string, digest: string) {
  if (!/^\d{6}$/.test(code)) return false;
  return timingSafeEqual(Buffer.from(otpDigest(code, context), "hex"), Buffer.from(digest, "hex"));
}
export function assertDevelopment() {
  if (process.env.NODE_ENV !== "development")
    throw new ContractError("SMS-провайдер ещё не подключён. Тестовые коды доступны только при локальной разработке.");
}
export function effectiveStatus(status: string, expires: Date | null) {
  return status !== "signed" && expires && expires.getTime() <= Date.now() ? "expired" : status;
}
export type Content = {
  creationKey?: string;
  type: ContractType;
  title: string;
  number: string;
  clientName: string;
  iin: string;
  phone: string;
  email: string;
  address: string;
  amount: string;
  firstPayment: string;
  secondPayment: string;
  thirdPayment: string;
  text: string;
  pdf: string | null;
  groupId: string;
  groupNumber: number;
  groupName: string;
  templateId: string;
  templateVersion: number;
  templateHash: string;
};
export type ContractInput = {
  creationKey?: string;
  type: ContractType;
  clientName: string;
  iin: string;
  phone: string;
  email: string;
  address: string;
  amount: string;
  groupId: string;
};

export function normalizeContractPhone(raw: string) {
  const input = raw.trim();
  if (!/^[+\d\s()\-]+$/.test(input)) throw new ContractError("Укажите корректный номер телефона");
  const digits = input.replace(/\D/g, "");
  if (/^\d{10}$/.test(digits)) return `+7${digits}`;
  if (/^7\d{10}$/.test(digits)) return `+${digits}`;
  if (/^8\d{10}$/.test(digits)) return `+7${digits.slice(1)}`;
  throw new ContractError("Укажите телефон из 10 цифр или номер с 7, +7 либо 8");
}

export function normalizeContractAmount(raw: string) {
  const input = raw.trim().replace(/[\s\u00a0\u202f]/g, "");
  if (!/^[\d.,]+$/.test(input)) throw new ContractError("Укажите сумму цифрами");
  const lastSeparator = Math.max(input.lastIndexOf("."), input.lastIndexOf(","));
  const trailingDigits = lastSeparator < 0 ? 0 : input.length - lastSeparator - 1;
  const decimal = lastSeparator >= 0 && trailingDigits >= 1 && trailingDigits <= 2;
  const whole = (decimal ? input.slice(0, lastSeparator) : input).replace(/[.,]/g, "");
  const fraction = decimal ? input.slice(lastSeparator + 1) : "";
  if (!/^\d{1,15}$/.test(whole) || (decimal && !/^\d{1,2}$/.test(fraction)))
    throw new ContractError("Укажите корректную сумму");
  const normalized = `${BigInt(whole)}${fraction ? `.${fraction}` : ""}`;
  if (BigInt(whole) === 0n && (!fraction || Number(fraction) === 0)) throw new ContractError("Сумма должна быть больше нуля");
  return normalized;
}

export function formatContractAmount(amount: string) {
  const [whole, fraction] = amount.split(".");
  const spaced = whole.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return fraction ? `${spaced},${fraction}` : spaced;
}
export function validateContent(input: Content): Content {
  const value = {
    ...input,
    title: input.title.trim(),
    number: input.number.trim(),
    clientName: input.clientName.trim(),
    iin: input.iin.replace(/\s/g, ""),
    phone: input.phone.replace(/[\s()-]/g, ""),
    email: input.email.trim().toLowerCase(),
    address: input.address.trim(),
    text: input.text.trim(),
    groupName: input.groupName.trim(),
  };
  if (
    !value.title ||
    !value.number ||
    !value.clientName ||
    !value.groupId ||
    !value.groupName ||
    !value.templateId ||
    !Object.hasOwn(CONTRACT_TYPE_LABELS, value.type) ||
    value.title.length > 200 ||
    value.number.length > 100 ||
    value.clientName.length > 300
  )
    throw new ContractError("Заполните название, номер и клиента");
  if (!/^\d{12}$/.test(value.iin)) throw new ContractError("ИИН/БИН должен содержать 12 цифр");
  if (!Number.isInteger(value.groupNumber) || value.groupNumber <= 0) throw new ContractError("Выберите группу");
  if (!/^\+\d{10,15}$/.test(value.phone)) throw new ContractError("Телефон должен быть в формате +77012345678");
  if (value.email && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email) || value.email.length > 254))
    throw new ContractError("Укажите корректный e-mail");
  if (value.address.length > 500) throw new ContractError("Адрес слишком длинный");
  if (!/^\d{1,15}(\.\d{1,2})?$/.test(value.amount))
    throw new ContractError("Укажите сумму в тенге, максимум два знака после точки");
  if (Boolean(value.text) === Boolean(value.pdf)) throw new ContractError("Укажите текст ИЛИ PDF");
  if (value.text.length > 200000) throw new ContractError("Текст слишком большой");
  if (value.pdf) {
    const bytes = Buffer.from(value.pdf, "base64");
    if (bytes.length > 10 * 1024 * 1024 || !bytes.subarray(0, 5).equals(Buffer.from("%PDF-")))
      throw new ContractError("Нужен PDF размером до 10 МБ");
  }
  return value;
}
export function snapshot(content: Content) {
  const documentHash = sha256(content.pdf ? Buffer.from(content.pdf, "base64") : Buffer.from(content.text, "utf8"));
  const payload = JSON.stringify({ format: 2, ...content, documentHash });
  return { payload, documentHash, snapshotHash: sha256(payload) };
}
