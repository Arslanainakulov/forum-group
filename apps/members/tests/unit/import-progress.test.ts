import { describe, expect, it } from "vitest";
import { PackageValidationError, validateHistoricalProgressPackage, type HistoricalProgressPackage } from "../../scripts/import-progress/core";

function basePackage(): HistoricalProgressPackage {
  return {
    package_version: "1.0",
    package_id: "test-package-001",
    target: { group_number: 3, cycle_number: 0 },
    participants: [
      {
        source_participant_id: "src-p-1",
        identity: { full_name: "Test Person", email: "test.person@example.test", phone: "+77010000099" },
        submissions: [
          {
            source_submission_id: "src-s-1",
            form_type: "goals",
            form_version: 1,
            meeting_number: null,
            status: "submitted",
            current_step: 1,
            created_at: "2026-02-01T08:00:00.000Z",
            updated_at: "2026-02-01T08:10:00.000Z",
            submitted_at: "2026-02-01T08:10:00.000Z",
            answers: { goal_one_sentence: "Example goal." },
          },
        ],
        goals: [
          {
            source_goal_id: "src-g-1",
            source_submission_id: "src-s-1",
            source_answer_question_key: "goal_one_sentence",
            kind: "primary",
            text: "Example goal.",
            success_criteria: null,
            target_date: null,
            status: "active",
            created_at: "2026-02-01T08:10:00.000Z",
            updated_at: "2026-02-01T08:10:00.000Z",
          },
        ],
        commitments: [],
      },
    ],
    reconciliation_expectations: {
      participants: 1,
      form_submissions: 1,
      form_answers: 1,
      goals: 1,
      commitments: 0,
      unresolved_records: 0,
    },
  };
}

describe("historical-progress package validation", () => {
  it("accepts a well-formed package and returns it typed", () => {
    const pkg = validateHistoricalProgressPackage(basePackage());
    expect(pkg.participants).toHaveLength(1);
    expect(pkg.participants[0].source_participant_id).toBe("src-p-1");
  });

  it("rejects an unsupported package_version", () => {
    const bad = { ...basePackage(), package_version: "0.9" };
    expect(() => validateHistoricalProgressPackage(bad)).toThrow(PackageValidationError);
  });

  it("rejects a goal referencing a submission id that doesn't exist in the same participant", () => {
    const bad = basePackage();
    bad.participants[0].goals[0].source_submission_id = "does-not-exist";
    expect(() => validateHistoricalProgressPackage(bad)).toThrow(/must reference a submission of the same participant/);
  });

  it("rejects duplicate source_submission_id across participants", () => {
    const bad = basePackage();
    const second = JSON.parse(JSON.stringify(basePackage().participants[0]));
    second.source_participant_id = "src-p-2";
    second.identity.email = "second.person@example.test";
    second.identity.phone = "+77010000098";
    bad.participants.push(second);
    // Force a collision.
    bad.participants[1].submissions[0].source_submission_id = "src-s-1";
    expect(() => validateHistoricalProgressPackage(bad)).toThrow(/duplicated in this package/);
  });

  it("rejects a submission missing submitted_at while status is submitted", () => {
    const bad = basePackage();
    bad.participants[0].submissions[0].submitted_at = null;
    expect(() => validateHistoricalProgressPackage(bad)).toThrow(/submitted_at is required/);
  });

  it("rejects an unknown form_type instead of silently accepting it", () => {
    const bad = basePackage();
    // @ts-expect-error intentionally invalid for the test
    bad.participants[0].submissions[0].form_type = "mystery_form";
    expect(() => validateHistoricalProgressPackage(bad)).toThrow(/is not one of/);
  });

  it("rejects when reconciliation_expectations don't match the actual package contents", () => {
    const bad = basePackage();
    bad.reconciliation_expectations.goals = 2;
    expect(() => validateHistoricalProgressPackage(bad)).toThrow(/declares 2 but the package actually contains 1/);
  });

  it("rejects a non-zero unresolved_records count", () => {
    const bad = basePackage();
    bad.reconciliation_expectations.unresolved_records = 1;
    expect(() => validateHistoricalProgressPackage(bad)).toThrow(/unresolved_records must be 0/);
  });

  it("rejects duplicate emails across participants (no fuzzy identity resolution)", () => {
    const bad = basePackage();
    const second = JSON.parse(JSON.stringify(basePackage().participants[0]));
    second.source_participant_id = "src-p-2";
    second.submissions[0].source_submission_id = "src-s-2";
    second.goals[0].source_goal_id = "src-g-2";
    second.goals[0].source_submission_id = "src-s-2";
    bad.participants.push(second);
    bad.reconciliation_expectations.participants = 2;
    bad.reconciliation_expectations.form_submissions = 2;
    bad.reconciliation_expectations.goals = 2;
    expect(() => validateHistoricalProgressPackage(bad)).toThrow(/email duplicates/);
  });

  it("rejects an invalid/unnormalizable phone", () => {
    const bad = basePackage();
    bad.participants[0].identity.phone = "n/a";
    expect(() => validateHistoricalProgressPackage(bad)).toThrow(/phone must contain 8-15 digits/);
  });
});
