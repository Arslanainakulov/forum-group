// Question types that are always auto-populated/informational, never something the participant
// fills in — used by both the participant-facing quiz (to exclude them from the step list) and
// the submit action (to exclude them from required-answer validation). A question can ALSO opt
// into this by setting config.editable === false regardless of its type (see
// isNonInteractiveQuestion below) — weekly.ts's meeting_date is a "date"-typed question marked
// that way on purpose (source: "schedule", editable: false) since it's meant to just reflect the
// meeting's own scheduled date, not something the participant enters. Before that flag was
// checked here, meeting_date fell through as a normal required interactive step with no
// pre-filled value — a real participant got stuck on it, entirely blank, as literally the first
// question of the form (caught live in the DB: a draft submission stalled at step 0 with only a
// manually-typed meeting_date answer and nothing else, matching a boss-reported "error while
// filling out the form"). "date" itself isn't in this type set because goals.ts's genuinely
// participant-editable goal_due_date uses the same type.
const NON_INTERACTIVE_TYPES = new Set(["system_field", "read_only_text", "dynamic_commitment_list"]);

export function isNonInteractiveQuestion(question: { type: string; config?: Record<string, unknown> | null }): boolean {
  return NON_INTERACTIVE_TYPES.has(question.type) || question.config?.editable === false;
}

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
