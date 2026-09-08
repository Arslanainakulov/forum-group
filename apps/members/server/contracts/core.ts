import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
export class ContractError extends Error {}
export const CONSENT = "Я ознакомился и принимаю условия договора";
export const sha256 = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");
export const newToken = () => randomBytes(32).toString("hex");
export const newOtp = () => String(randomInt(100000, 1000000));
export function otpDigest(code: string, context: string) {
  const secret = process.env.CONTRACTS_OTP_SECRET;
  if (!secret || secret.length < 32)
    throw new ContractError("CONTRACTS_OTP_SECRET must contain at least 32 characters");
  return createHmac("sha256", secret).update(`${context}:${code}`).digest("hex");
}
export function matchesOtp(code: string, context: string, digest: string) {
  if (!/^\d{6}$/.test(code)) return false;
  return timingSafeEqual(Buffer.from(otpDigest(code, context), "hex"), Buffer.from(digest, "hex"));
}
export function assertDevelopment() {
  if (process.env.NODE_ENV !== "development")
    throw new ContractError("SMS provider is not configured. OTP is available only in development.");
}
export function effectiveStatus(status: string, expires: Date | null) {
  return status !== "signed" && expires && expires.getTime() <= Date.now() ? "expired" : status;
}
export type Content = {
  title: string;
  number: string;
  clientName: string;
  phone: string;
  amount: string;
  text: string;
  pdf: string | null;
};
export function validateContent(input: Content): Content {
  const value = {
    ...input,
    title: input.title.trim(),
    number: input.number.trim(),
    clientName: input.clientName.trim(),
    phone: input.phone.replace(/[\s()-]/g, ""),
    text: input.text.trim(),
  };
  if (
    !value.title ||
    !value.number ||
    !value.clientName ||
    value.title.length > 200 ||
    value.number.length > 100 ||
    value.clientName.length > 300
  )
    throw new ContractError("Заполните название, номер и клиента");
  if (!/^\+\d{10,15}$/.test(value.phone)) throw new ContractError("Телефон должен быть в формате +77012345678");
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(value.amount))
    throw new ContractError("Укажите сумму в тенге, максимум два знака после точки");
  if (Boolean(value.text) === Boolean(value.pdf)) throw new ContractError("Укажите текст ИЛИ PDF");
  if (value.text.length > 200000) throw new ContractError("Текст слишком большой");
  if (value.pdf) {
    const bytes = Buffer.from(value.pdf, "base64");
    if (bytes.length > 1024 * 1024 || !bytes.subarray(0, 5).equals(Buffer.from("%PDF-")))
      throw new ContractError("Нужен PDF размером до 1 МБ");
  }
  return value;
}
export function snapshot(content: Content) {
  const documentHash = sha256(content.pdf ? Buffer.from(content.pdf, "base64") : Buffer.from(content.text, "utf8"));
  const payload = JSON.stringify({ format: 1, ...content, documentHash });
  return { payload, documentHash, snapshotHash: sha256(payload) };
}
