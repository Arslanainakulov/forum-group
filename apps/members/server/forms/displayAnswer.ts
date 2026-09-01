// Read-only rendering of an answer value for the facilitator's submission viewer. No
// framework imports — safe wherever it's used. `config` is optional and, when the caller has it
// handy (every current caller does — it's just the question's own already-loaded config column),
// only used to resolve zone_scan's zone keys to their human names; every other type ignores it.
export function formatAnswerForDisplay(value: unknown, type: string, config?: Record<string, unknown> | null): string {
  if (value === null || value === undefined) return "—";

  if (type === "consent_checkbox" || type === "confirmation_checkbox") {
    return value === true ? "да" : "нет";
  }
  if (type === "multi_choice" && Array.isArray(value)) {
    return value.length > 0 ? value.join(", ") : "—";
  }
  // Weekly's business_scan: { market_sales: 7, ... } — without a case here this fell through to
  // the generic object branch below and showed raw internal zone keys (e.g. "market_sales: 7")
  // instead of the zone's actual name. Falls back to the raw key only if config wasn't passed or
  // doesn't have a matching zone (never happens for a real business_scan answer/config pair).
  if (type === "zone_scan" && typeof value === "object" && !Array.isArray(value)) {
    const zones = Array.isArray(config?.zones) ? (config!.zones as { key: string; name: string }[]) : null;
    const entries = Object.entries(value as Record<string, unknown>).filter(([, v]) => typeof v === "number");
    if (entries.length === 0) return "—";
    return entries.map(([key, v]) => `${zones?.find((z) => z.key === key)?.name ?? key}: ${v}`).join("; ");
  }
  // Weekly's last_commitments: { [commitmentId]: status }. This function has no DB access (see
  // file header) so it can't resolve a commitment ID to its action text the way the weekly PDF
  // report does — showing just the statuses is still far better than the generic object branch's
  // raw UUID keys (or, worse, "[object Object]" if the value ever arrives as an array of status
  // strings instead of this object shape — defended against here too).
  if (type === "status_per_commitment" && value !== null && typeof value === "object") {
    const statuses = Array.isArray(value)
      ? (value as unknown[]).map((v) => (typeof v === "string" ? v : String(v)))
      : Object.values(value as Record<string, unknown>).map((v) => String(v));
    const nonEmpty = statuses.filter((s) => s.trim().length > 0);
    return nonEmpty.length > 0 ? nonEmpty.join(", ") : "—";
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
