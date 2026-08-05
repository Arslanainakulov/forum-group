// Shared by the client QuizRunner (UX-level check) and the server submit action (the
// authoritative check). No framework/db imports — safe for both bundles.
export function isAnswerEmpty(value: unknown, questionType: string): boolean {
  if (questionType === "consent_checkbox" || questionType === "confirmation_checkbox") {
    return value !== true;
  }
  if (value === null || value === undefined) return true;

  // Structured types have one "primary" sub-field that determines whether the question was
  // meaningfully answered — checking "are all sub-fields empty" is wrong here because some
  // sub-fields (e.g. money's currency) carry a non-empty default regardless of user input.
  if (questionType === "money" || questionType === "money_or_na") {
    const v = value as { amount?: unknown; na?: boolean };
    if (questionType === "money_or_na" && v.na === true) return false;
    return v.amount === undefined || v.amount === null || String(v.amount).trim() === "";
  }
  if (questionType === "metric_definition") {
    const v = value as { name?: string };
    return !v.name || v.name.trim() === "";
  }
  if (questionType === "support_goal") {
    const v = value as { result?: string };
    return !v.result || v.result.trim() === "";
  }
  if (questionType === "action_commitment") {
    const v = value as { what?: string };
    return !v.what || v.what.trim() === "";
  }
  if (questionType === "referral_contact") {
    const v = value as { name?: string };
    return !v.name || v.name.trim() === "";
  }

  if (typeof value === "string") return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "object") {
    return Object.values(value as Record<string, unknown>).every((v) => isAnswerEmpty(v, ""));
  }
  return false;
}

/**
 * A question marked required in its template can still have nothing to answer: weekly's
 * dynamic_metric_inputs only has content if the goal form defined leading metrics, and
 * status_per_commitment/result_per_commitment only have content if a prior post_meeting
 * created commitments. Blocking submission on a question the participant has no way to
 * fill in is a bug, not a feature — this is the one place that decides it's not actually
 * required in that case. Used identically client-side (UX) and server-side (authoritative).
 */
export function isEffectivelyRequired(
  question: { type: string; required: boolean },
  context: { hasCommitments: boolean; hasMetrics: boolean }
): boolean {
  if (!question.required) return false;
  if (question.type === "dynamic_metric_inputs" && !context.hasMetrics) return false;
  if (
    (question.type === "status_per_commitment" || question.type === "result_per_commitment") &&
    !context.hasCommitments
  ) {
    return false;
  }
  return true;
}
