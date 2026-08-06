// Read-only rendering of an answer value for the facilitator's submission viewer. No
// framework imports — safe wherever it's used.
export function formatAnswerForDisplay(value: unknown, type: string): string {
  if (value === null || value === undefined) return "—";

  if (type === "consent_checkbox" || type === "confirmation_checkbox") {
    return value === true ? "да" : "нет";
  }
  if (type === "multi_choice" && Array.isArray(value)) {
    return value.length > 0 ? value.join(", ") : "—";
  }
  if (type === "money" || type === "money_or_na") {
    const v = value as { amount?: unknown; currency?: string; na?: boolean; comment?: string };
    if (v.na) return "не применимо";
    if (!v.amount) return "—";
    const amount = `${v.amount} ${v.currency ?? ""}`.trim();
    return v.comment && v.comment.trim() ? `${amount} · Комментарий: ${v.comment.trim()}` : amount;
  }
  if (type === "metric_definition") {
    const v = value as { name?: string; unit?: string; currentValue?: string; weeklyTargetValue?: string };
    if (!v.name) return "—";
    return `${v.name}${v.unit ? ` (${v.unit})` : ""}: ${v.currentValue ?? "?"} → ${v.weeklyTargetValue ?? "?"}`;
  }
  if (type === "support_goal") {
    const v = value as { area?: string; result?: string; measurement?: string };
    if (!v.result) return "—";
    return `${v.area ? v.area + " — " : ""}${v.result}${v.measurement ? ` (${v.measurement})` : ""}`;
  }
  if (type === "action_commitment") {
    const v = value as { what?: string; dueOn?: string; verifiableResult?: string };
    if (!v.what) return "—";
    return `${v.what}${v.dueOn ? ` · до ${v.dueOn}` : ""}${v.verifiableResult ? ` · результат: ${v.verifiableResult}` : ""}`;
  }
  if (type === "referral_contact") {
    const v = value as { name?: string; companyRole?: string; reason?: string; hasConsent?: boolean; contact?: string };
    if (!v.name) return "—";
    const contact = v.hasConsent && v.contact ? `, контакт: ${v.contact}` : ", без согласия на контакт";
    return `${v.name}${v.companyRole ? ` (${v.companyRole})` : ""}${v.reason ? ` — ${v.reason}` : ""}${contact}`;
  }
  if (type === "read_only_text") return "—"; // informational, never actually answered
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).filter(([, v]) => v !== "" && v !== null && v !== undefined);
    if (entries.length === 0) return "—";
    return entries.map(([k, v]) => `${k}: ${v}`).join("; ");
  }

  const str = String(value).trim();
  return str.length > 0 ? str : "—";
}
