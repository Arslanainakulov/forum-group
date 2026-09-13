// Historical-progress import — the "second half" of onboarding a real participant, distinct
// from scripts/import-participants (which only creates login/roster records). This one loads a
// reviewed, already-real package of past submissions/goals/commitments so a participant who is
// already registered (has a profile + group membership, per HISTORICAL_PROGRESS_IMPORT.md's
// documented order of operations) can see their history in "Мой прогресс".
//
// This module is pure validation/shape logic — no database access, no filesystem access — so it
// can be unit-tested against a synthetic package without a DB, exactly like
// scripts/import-participants/core.ts.
import { normalizePhone } from "../../server/auth/phone";

export const SUPPORTED_PACKAGE_VERSION = "1.0";
export const KNOWN_FORM_TYPES = ["point_a", "goals", "weekly", "post_meeting", "final"] as const;
export const KNOWN_SUBMISSION_STATUSES = ["draft", "submitted", "reopened"] as const;
export const KNOWN_GOAL_STATUSES = ["active", "achieved", "partial", "dropped"] as const;
export const KNOWN_COMMITMENT_STATUSES = ["open", "completed", "overdue", "cancelled"] as const;

export type FormType = (typeof KNOWN_FORM_TYPES)[number];
export type SubmissionStatus = (typeof KNOWN_SUBMISSION_STATUSES)[number];

export interface PackageSubmission {
  source_submission_id: string;
  form_type: FormType;
  form_version: number;
  meeting_number: number | null;
  status: SubmissionStatus;
  current_step: number;
  created_at: string;
  updated_at: string;
  submitted_at: string | null;
  answers: Record<string, unknown>;
}

export interface PackageGoal {
  source_goal_id: string;
  source_submission_id: string;
  source_answer_question_key: string | null;
  kind: "primary" | "secondary";
  text: string;
  success_criteria: string | null;
  target_date: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface PackageCommitment {
  source_commitment_id: string;
  source_submission_id: string;
  source_answer_question_key: string | null;
  meeting_number: number;
  action: string;
  due_on: string | null;
  done_criteria: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface PackageParticipant {
  source_participant_id: string;
  identity: {
    full_name: string;
    email: string;
    phone: string;
  };
  submissions: PackageSubmission[];
  goals: PackageGoal[];
  commitments: PackageCommitment[];
}

export interface HistoricalProgressPackage {
  package_version: string;
  synthetic?: boolean;
  package_id: string;
  target: {
    group_number: number;
    cycle_number: number;
  };
  participants: PackageParticipant[];
  reconciliation_expectations: {
    participants: number;
    form_submissions: number;
    form_answers: number;
    goals: number;
    commitments: number;
    unresolved_records: number;
  };
}

export class PackageValidationError extends Error {
  readonly issues: string[];
  constructor(issues: string[]) {
    const shown = issues.slice(0, 80);
    const remainder = issues.length - shown.length;
    const suffix = remainder > 0 ? `\n  - ...and ${remainder} more issue(s)` : "";
    super(`Historical-progress package failed validation with ${issues.length} issue(s):\n  - ${shown.join("\n  - ")}${suffix}`);
    this.name = "PackageValidationError";
    this.issues = issues;
  }
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0;
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isIsoDateTime(v: unknown): v is string {
  return typeof v === "string" && !Number.isNaN(Date.parse(v));
}

function isIsoDate(v: unknown): v is string {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
}

/**
 * Validates a package's shape, cross-references, and declared-vs-actual reconciliation counts —
 * entirely offline. Never touches the database and never fuzzy-matches anything; every reference
 * (source_submission_id inside a goal/commitment) must point at an exact sibling record in the
 * same package, or validation fails.
 */
export function validateHistoricalProgressPackage(raw: unknown): HistoricalProgressPackage {
  const issues: string[] = [];
  const pkg = raw as Partial<HistoricalProgressPackage> | null;

  if (!pkg || typeof pkg !== "object") {
    throw new PackageValidationError(["package root must be a JSON object"]);
  }
  if (pkg.package_version !== SUPPORTED_PACKAGE_VERSION) {
    issues.push(`package_version must be "${SUPPORTED_PACKAGE_VERSION}", got ${JSON.stringify(pkg.package_version)}`);
  }
  if (!isNonEmptyString(pkg.package_id)) issues.push("package_id is required");
  if (!pkg.target || typeof pkg.target !== "object") {
    issues.push("target is required");
  } else {
    if (!Number.isSafeInteger(pkg.target.group_number) || pkg.target.group_number <= 0) {
      issues.push("target.group_number must be a positive integer");
    }
    // 0 is allowed (not just positive numbers): a pre-existing-system archival cycle is commonly
    // numbered 0 precisely so it can never collide with the app's own cycle numbering, which
    // starts at 1 — see server/db/seed.ts's synthetic historical cycle for the same convention.
    if (!Number.isSafeInteger(pkg.target.cycle_number) || pkg.target.cycle_number < 0) {
      issues.push("target.cycle_number must be a non-negative integer");
    }
  }
  if (!Array.isArray(pkg.participants) || pkg.participants.length === 0) {
    issues.push("participants must be a non-empty array");
  }
  if (issues.length > 0) throw new PackageValidationError(issues);

  const participants = pkg.participants as PackageParticipant[];
  const seenSourceParticipantIds = new Set<string>();
  const seenSourceSubmissionIds = new Set<string>();
  const seenSourceGoalIds = new Set<string>();
  const seenSourceCommitmentIds = new Set<string>();
  const seenEmails = new Map<string, string>();
  const seenPhones = new Map<string, string>();

  let totalSubmissions = 0;
  let totalAnswers = 0;
  let totalGoals = 0;
  let totalCommitments = 0;

  participants.forEach((p, pIndex) => {
    const label = `participants[${pIndex}]`;
    if (!isNonEmptyString(p.source_participant_id)) {
      issues.push(`${label}.source_participant_id is required`);
    } else if (seenSourceParticipantIds.has(p.source_participant_id)) {
      issues.push(`${label}.source_participant_id "${p.source_participant_id}" is duplicated in this package`);
    } else {
      seenSourceParticipantIds.add(p.source_participant_id);
    }

    if (!p.identity || typeof p.identity !== "object") {
      issues.push(`${label}.identity is required`);
      return;
    }
    if (!isNonEmptyString(p.identity.full_name)) issues.push(`${label}.identity.full_name is required`);
    const email = p.identity.email?.trim().toLowerCase();
    if (!email || !isValidEmail(email)) {
      issues.push(`${label}.identity.email is invalid`);
    } else {
      const dupe = seenEmails.get(email);
      if (dupe) issues.push(`${label}.identity.email duplicates ${dupe} in this package`);
      seenEmails.set(email, label);
    }
    const phone = p.identity.phone ? normalizePhone(p.identity.phone) : null;
    if (!phone) {
      issues.push(`${label}.identity.phone must contain 8-15 digits`);
    } else {
      const dupe = seenPhones.get(phone);
      if (dupe) issues.push(`${label}.identity.phone duplicates ${dupe} in this package`);
      seenPhones.set(phone, label);
    }

    const submissions = Array.isArray(p.submissions) ? p.submissions : [];
    const localSubmissionIds = new Set<string>();
    submissions.forEach((s, sIndex) => {
      const sLabel = `${label}.submissions[${sIndex}]`;
      totalSubmissions++;
      if (!isNonEmptyString(s.source_submission_id)) {
        issues.push(`${sLabel}.source_submission_id is required`);
      } else if (seenSourceSubmissionIds.has(s.source_submission_id)) {
        issues.push(`${sLabel}.source_submission_id "${s.source_submission_id}" is duplicated in this package`);
      } else {
        seenSourceSubmissionIds.add(s.source_submission_id);
        localSubmissionIds.add(s.source_submission_id);
      }
      if (!KNOWN_FORM_TYPES.includes(s.form_type as FormType)) {
        issues.push(`${sLabel}.form_type "${s.form_type}" is not one of ${KNOWN_FORM_TYPES.join(", ")}`);
      }
      if (!Number.isSafeInteger(s.form_version) || s.form_version <= 0) {
        issues.push(`${sLabel}.form_version must be a positive integer`);
      }
      if (s.meeting_number !== null && (!Number.isSafeInteger(s.meeting_number) || s.meeting_number <= 0)) {
        issues.push(`${sLabel}.meeting_number must be null or a positive integer`);
      }
      if (!KNOWN_SUBMISSION_STATUSES.includes(s.status as SubmissionStatus)) {
        issues.push(`${sLabel}.status "${s.status}" is not one of ${KNOWN_SUBMISSION_STATUSES.join(", ")}`);
      }
      if (!isIsoDateTime(s.created_at)) issues.push(`${sLabel}.created_at must be an ISO datetime`);
      if (!isIsoDateTime(s.updated_at)) issues.push(`${sLabel}.updated_at must be an ISO datetime`);
      if (s.status === "submitted" && !isIsoDateTime(s.submitted_at)) {
        issues.push(`${sLabel}.submitted_at is required (ISO datetime) when status is "submitted"`);
      }
      if (!s.answers || typeof s.answers !== "object" || Array.isArray(s.answers)) {
        issues.push(`${sLabel}.answers must be an object`);
      } else {
        totalAnswers += Object.keys(s.answers).length;
      }
    });

    const goals = Array.isArray(p.goals) ? p.goals : [];
    goals.forEach((g, gIndex) => {
      const gLabel = `${label}.goals[${gIndex}]`;
      totalGoals++;
      if (!isNonEmptyString(g.source_goal_id)) {
        issues.push(`${gLabel}.source_goal_id is required`);
      } else if (seenSourceGoalIds.has(g.source_goal_id)) {
        issues.push(`${gLabel}.source_goal_id "${g.source_goal_id}" is duplicated in this package`);
      } else {
        seenSourceGoalIds.add(g.source_goal_id);
      }
      if (!isNonEmptyString(g.source_submission_id) || !localSubmissionIds.has(g.source_submission_id)) {
        issues.push(`${gLabel}.source_submission_id must reference a submission of the same participant`);
      }
      if (g.kind !== "primary" && g.kind !== "secondary") issues.push(`${gLabel}.kind must be "primary" or "secondary"`);
      if (!isNonEmptyString(g.text)) issues.push(`${gLabel}.text is required`);
      if (!KNOWN_GOAL_STATUSES.includes(g.status as (typeof KNOWN_GOAL_STATUSES)[number])) {
        issues.push(`${gLabel}.status "${g.status}" is not one of ${KNOWN_GOAL_STATUSES.join(", ")}`);
      }
      if (g.target_date !== null && g.target_date !== undefined && !isIsoDate(g.target_date)) {
        issues.push(`${gLabel}.target_date must be null or an ISO date (YYYY-MM-DD)`);
      }
    });

    const commitments = Array.isArray(p.commitments) ? p.commitments : [];
    commitments.forEach((c, cIndex) => {
      const cLabel = `${label}.commitments[${cIndex}]`;
      totalCommitments++;
      if (!isNonEmptyString(c.source_commitment_id)) {
        issues.push(`${cLabel}.source_commitment_id is required`);
      } else if (seenSourceCommitmentIds.has(c.source_commitment_id)) {
        issues.push(`${cLabel}.source_commitment_id "${c.source_commitment_id}" is duplicated in this package`);
      } else {
        seenSourceCommitmentIds.add(c.source_commitment_id);
      }
      if (!isNonEmptyString(c.source_submission_id) || !localSubmissionIds.has(c.source_submission_id)) {
        issues.push(`${cLabel}.source_submission_id must reference a submission of the same participant`);
      }
      if (!Number.isSafeInteger(c.meeting_number) || c.meeting_number <= 0) {
        issues.push(`${cLabel}.meeting_number must be a positive integer`);
      }
      if (!isNonEmptyString(c.action)) issues.push(`${cLabel}.action is required`);
      if (c.due_on !== null && c.due_on !== undefined && !isIsoDate(c.due_on)) {
        issues.push(`${cLabel}.due_on must be null or an ISO date (YYYY-MM-DD)`);
      }
      if (!KNOWN_COMMITMENT_STATUSES.includes(c.status as (typeof KNOWN_COMMITMENT_STATUSES)[number])) {
        issues.push(`${cLabel}.status "${c.status}" is not one of ${KNOWN_COMMITMENT_STATUSES.join(", ")}`);
      }
    });
  });

  const expectations = pkg.reconciliation_expectations;
  if (!expectations || typeof expectations !== "object") {
    issues.push("reconciliation_expectations is required");
  } else {
    const checks: Array<[string, number, number]> = [
      ["participants", expectations.participants, participants.length],
      ["form_submissions", expectations.form_submissions, totalSubmissions],
      ["form_answers", expectations.form_answers, totalAnswers],
      ["goals", expectations.goals, totalGoals],
      ["commitments", expectations.commitments, totalCommitments],
    ];
    for (const [field, declared, actual] of checks) {
      if (declared !== actual) {
        issues.push(`reconciliation_expectations.${field} declares ${declared} but the package actually contains ${actual}`);
      }
    }
    if (expectations.unresolved_records !== 0) {
      issues.push("reconciliation_expectations.unresolved_records must be 0 — resolve or drop unresolved records before packaging");
    }
  }

  if (issues.length > 0) throw new PackageValidationError(issues);
  return pkg as HistoricalProgressPackage;
}
