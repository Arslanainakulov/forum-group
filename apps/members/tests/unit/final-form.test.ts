import { describe, expect, it } from "vitest";
import { isAnswerEmpty } from "../../server/forms/validation";
import { formatAnswerForDisplay } from "../../server/forms/displayAnswer";
import { shouldShowQuestion } from "../../server/forms/visibility";
import { finalQuestions } from "../../server/db/content/final";

describe("final/NPS form content (Анкета 5) — new field types", () => {
  it("has no duplicate question keys and all showIf references resolve to a real key in the same form", () => {
    const keys = new Set(finalQuestions.map((q) => q.key));
    expect(keys.size).toBe(finalQuestions.length);

    for (const q of finalQuestions) {
      const showIf = q.config?.showIf;
      if (typeof showIf !== "string") continue;
      const referencedKey = showIf.match(/^(\w+)/)?.[1];
      expect(keys.has(referencedKey ?? "")).toBe(true);
    }
  });

  it("referral_contact is empty only when the name is blank", () => {
    expect(isAnswerEmpty({}, "referral_contact")).toBe(true);
    expect(isAnswerEmpty({ name: "" }, "referral_contact")).toBe(true);
    expect(isAnswerEmpty({ companyRole: "CEO" }, "referral_contact")).toBe(true); // name still blank
    expect(isAnswerEmpty({ name: "Ержан" }, "referral_contact")).toBe(false);
  });

  it("read_only_text is never required (matches system_field's existing treatment)", () => {
    const q = finalQuestions.find((q) => q.key === "final_goal_summary")!;
    expect(q.type).toBe("read_only_text");
    expect(q.required).toBe(false);
  });

  it("displays a referral_contact answer readably, distinguishing consent vs no-consent", () => {
    expect(
      formatAnswerForDisplay(
        { name: "Ержан", companyRole: "CEO, стартап", reason: "ищет команду", hasConsent: true, contact: "+7700..." },
        "referral_contact"
      )
    ).toBe("Ержан (CEO, стартап) — ищет команду, контакт: +7700...");
    expect(formatAnswerForDisplay({ name: "Ержан", hasConsent: false }, "referral_contact")).toBe(
      "Ержан, без согласия на контакт"
    );
    expect(formatAnswerForDisplay({}, "referral_contact")).toBe("—");
  });

  it("displays read_only_text as em dash (never a stray editable value)", () => {
    expect(formatAnswerForDisplay("anything", "read_only_text")).toBe("—");
  });

  // Regression (2026-08-06): goals' G3 (avg monthly revenue) helpText asks participants to note
  // seasonality "в комментарии" but had no field for one — added an optional comment sub-field.
  // Old answers saved before this existed have no comment key at all and must still display fine.
  it("displays a money answer's comment when present, and is unaffected when it's absent", () => {
    expect(formatAnswerForDisplay({ amount: "500000", currency: "KZT", comment: "лето выше" }, "money")).toBe(
      "500000 KZT · Комментарий: лето выше"
    );
    expect(formatAnswerForDisplay({ amount: "500000", currency: "KZT" }, "money")).toBe("500000 KZT");
    expect(formatAnswerForDisplay({ amount: "500000", currency: "KZT", comment: "  " }, "money")).toBe("500000 KZT");
  });

  it("F34a shows only when the boundaries question is да or не уверен (facilitator_only pair)", () => {
    const answers = { final_boundaries_violated: "да" };
    const q = finalQuestions.find((q) => q.key === "final_boundaries_detail")!;
    expect(shouldShowQuestion(q.config, answers)).toBe(true);
    expect(shouldShowQuestion(q.config, { final_boundaries_violated: "нет" })).toBe(false);
  });

  it("F37 shows only when the NPS score is 8 or below", () => {
    const q = finalQuestions.find((q) => q.key === "final_nps_improve")!;
    expect(shouldShowQuestion(q.config, { final_nps_score: 8 })).toBe(true);
    expect(shouldShowQuestion(q.config, { final_nps_score: 9 })).toBe(false);
    expect(shouldShowQuestion(q.config, {})).toBe(true); // not answered yet — fail open
  });

  it("F44a's showIf list survives option values that (unlike the source doc) avoid embedded commas", () => {
    const consentQ = finalQuestions.find((q) => q.key === "final_quote_consent")!;
    const options = consentQ.config?.options as string[];
    expect(options.every((o) => !o.includes(","))).toBe(true); // the actual bug this test guards against

    const q = finalQuestions.find((q) => q.key === "final_quote_text")!;
    expect(shouldShowQuestion(q.config, { final_quote_consent: "да — анонимно" })).toBe(true);
    expect(shouldShowQuestion(q.config, { final_quote_consent: "да — с именем и компанией" })).toBe(true);
    expect(shouldShowQuestion(q.config, { final_quote_consent: "нет" })).toBe(false);
  });
});
