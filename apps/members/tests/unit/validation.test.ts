import { describe, it, expect } from "vitest";
import { isAnswerEmpty, isEffectivelyRequired } from "../../server/forms/validation";

describe("isAnswerEmpty", () => {
  it("treats a checkbox as empty unless it is exactly true", () => {
    expect(isAnswerEmpty(false, "consent_checkbox")).toBe(true);
    expect(isAnswerEmpty(undefined, "confirmation_checkbox")).toBe(true);
    expect(isAnswerEmpty(true, "consent_checkbox")).toBe(false);
  });

  it("treats plain strings/arrays as empty when blank", () => {
    expect(isAnswerEmpty("", "long_text")).toBe(true);
    expect(isAnswerEmpty("   ", "long_text")).toBe(true);
    expect(isAnswerEmpty([], "multi_choice")).toBe(true);
    expect(isAnswerEmpty(["a"], "multi_choice")).toBe(false);
    expect(isAnswerEmpty(0, "number")).toBe(false);
  });

  // Regression: a money answer with a blank amount but a non-blank default currency
  // must still count as empty — "are all sub-fields blank" is the wrong check here.
  it("money is empty when amount is blank, regardless of currency", () => {
    expect(isAnswerEmpty({ amount: "", currency: "KZT" }, "money")).toBe(true);
    expect(isAnswerEmpty({ amount: "5000", currency: "KZT" }, "money")).toBe(false);
  });

  // Regression (2026-08-06): adding an optional comment field to a money question (some
  // questions' helpText asks for one, e.g. "если бизнес сезонный, укажи это в комментарии")
  // must never affect whether the answer counts as empty/answered — only amount/na do. This is
  // also what keeps the change safe for people mid-quiz: an answer saved before the comment
  // field existed, or saved without filling it in, must validate identically to one with a
  // comment.
  it("a comment on a money answer never affects whether it's empty", () => {
    expect(isAnswerEmpty({ amount: "", currency: "KZT", comment: "сезонный бизнес" }, "money")).toBe(true);
    expect(isAnswerEmpty({ amount: "5000", currency: "KZT" }, "money")).toBe(false);
    expect(isAnswerEmpty({ amount: "5000", currency: "KZT", comment: "" }, "money")).toBe(false);
    expect(isAnswerEmpty({ amount: "5000", currency: "KZT", comment: "лето выше" }, "money")).toBe(false);
  });

  it("money_or_na counts an explicit n/a as answered", () => {
    expect(isAnswerEmpty({ na: true }, "money_or_na")).toBe(false);
    expect(isAnswerEmpty({ amount: "", currency: "KZT" }, "money_or_na")).toBe(true);
  });

  it("metric_definition is empty until it has a name", () => {
    expect(isAnswerEmpty({ unit: "%", currentValue: "1" }, "metric_definition")).toBe(true);
    expect(isAnswerEmpty({ name: "MRR", unit: "%" }, "metric_definition")).toBe(false);
  });

  it("support_goal is empty until it has a result", () => {
    expect(isAnswerEmpty({ area: "энергия/здоровье" }, "support_goal")).toBe(true);
    expect(isAnswerEmpty({ area: "энергия/здоровье", result: "спать 7ч" }, "support_goal")).toBe(false);
  });

  it("action_commitment is empty until it has a 'what'", () => {
    expect(isAnswerEmpty({ dueOn: "2026-08-11" }, "action_commitment")).toBe(true);
    expect(isAnswerEmpty({ what: "Позвонить клиенту", dueOn: "2026-08-11" }, "action_commitment")).toBe(false);
  });

  it("dynamic keyed maps (status/result per commitment) are empty only with no real values", () => {
    expect(isAnswerEmpty({}, "status_per_commitment")).toBe(true);
    expect(isAnswerEmpty({ "commitment-1": "" }, "status_per_commitment")).toBe(true);
    expect(isAnswerEmpty({ "commitment-1": "выполнено" }, "status_per_commitment")).toBe(false);
  });
});

describe("isEffectivelyRequired", () => {
  const noSources = { hasCommitments: false, hasMetrics: false };
  const withSources = { hasCommitments: true, hasMetrics: true };

  it("a non-required question is never required, regardless of context", () => {
    expect(isEffectivelyRequired({ type: "long_text", required: false }, withSources)).toBe(false);
  });

  it("ordinary required question types stay required regardless of commitment/metric context", () => {
    expect(isEffectivelyRequired({ type: "long_text", required: true }, noSources)).toBe(true);
  });

  // Regression: a real user got stuck on a required dynamic_metric_inputs question because
  // the goal form never defined any leading metrics — there was nothing to answer, but the
  // question still blocked "Далее". A required question with zero possible source items must
  // not block submission.
  it("dynamic_metric_inputs is not required when the goal defined no metrics", () => {
    expect(isEffectivelyRequired({ type: "dynamic_metric_inputs", required: true }, noSources)).toBe(false);
    expect(isEffectivelyRequired({ type: "dynamic_metric_inputs", required: true }, withSources)).toBe(true);
  });

  it("status_per_commitment / result_per_commitment are not required with no open commitments", () => {
    expect(isEffectivelyRequired({ type: "status_per_commitment", required: true }, noSources)).toBe(false);
    expect(isEffectivelyRequired({ type: "result_per_commitment", required: true }, noSources)).toBe(false);
    expect(isEffectivelyRequired({ type: "status_per_commitment", required: true }, withSources)).toBe(true);
  });
});
