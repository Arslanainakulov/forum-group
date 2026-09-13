import { describe, it, expect } from "vitest";
import { shouldShowQuestion } from "../../server/forms/visibility";

describe("shouldShowQuestion", () => {
  it("shows a question with no showIf config", () => {
    expect(shouldShowQuestion(undefined, {})).toBe(true);
    expect(shouldShowQuestion({}, {})).toBe(true);
  });

  // Regression: a real user answered "нет" to "нужно ли менять цель" and the follow-up
  // "новая формулировка и причина изменения" still appeared, asking about a change they
  // just said they didn't want to make.
  it('"!=" hides the follow-up once the guard answer matches', () => {
    const config = { showIf: "goal_change_needed != нет" };
    expect(shouldShowQuestion(config, { goal_change_needed: "нет" })).toBe(false);
    expect(shouldShowQuestion(config, { goal_change_needed: "существенно изменить цель" })).toBe(true);
    expect(shouldShowQuestion(config, {})).toBe(true); // not answered yet — fail open
  });

  it('"<=" hides a confidence-booster follow-up once confidence is high enough', () => {
    const config = { showIf: "goal_confidence <= 6" };
    expect(shouldShowQuestion(config, { goal_confidence: 8 })).toBe(false);
    expect(shouldShowQuestion(config, { goal_confidence: 5 })).toBe(true);
    expect(shouldShowQuestion(config, {})).toBe(true); // no numeric answer yet — fail open
  });

  it('"in [...]" only shows the follow-up for listed answers', () => {
    const config = { showIf: "conflict_of_interest in [да, не уверен]" };
    expect(shouldShowQuestion(config, { conflict_of_interest: "нет" })).toBe(false);
    expect(shouldShowQuestion(config, { conflict_of_interest: "да" })).toBe(true);
    expect(shouldShowQuestion(config, { conflict_of_interest: "не уверен" })).toBe(true);
  });

  it("fails open (always shows) for a pattern it doesn't recognize", () => {
    const config = { showIf: "any commitment_status in [частично, не выполнено]" };
    expect(shouldShowQuestion(config, {})).toBe(true);
  });
});
