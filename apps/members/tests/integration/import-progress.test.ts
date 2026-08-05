import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { eq, and, like } from "drizzle-orm";
import { db } from "../../server/db/client";
import {
  organizations,
  cycleEnrollments,
  groupMemberships,
  profiles,
  cycles,
  meetings,
  formTemplates,
  formVersions,
  formSubmissions,
  formAnswers,
  formAssignments,
  goals,
  commitments,
} from "../../server/db/schema";
import { validateHistoricalProgressPackage, type HistoricalProgressPackage } from "../../scripts/import-progress/core";
import { emptySummary, run } from "../../scripts/import-progress/run";
import { requireParticipantEnrollment } from "../../server/auth/authorize";
import { ForbiddenError } from "../../server/auth/errors";
import { actorByEmail } from "../helpers/fixtures";

function bobPackage(overrides: Partial<HistoricalProgressPackage> = {}): HistoricalProgressPackage {
  const base: HistoricalProgressPackage = {
    package_version: "1.0",
    package_id: "test-bob-history-001",
    target: { group_number: 3, cycle_number: 0 },
    participants: [
      {
        source_participant_id: "test-src-bob",
        identity: { full_name: "Bob", email: "bob@example.test", phone: "+77010000005" },
        submissions: [
          {
            source_submission_id: "test-src-bob-goals",
            form_type: "goals",
            form_version: 1,
            meeting_number: null,
            status: "submitted",
            current_step: 1,
            created_at: "2026-02-01T08:00:00.000Z",
            updated_at: "2026-02-01T08:10:00.000Z",
            submitted_at: "2026-02-01T08:10:00.000Z",
            answers: { goal_one_sentence: "Bob's imported historical goal." },
          },
          {
            source_submission_id: "test-src-bob-post-meeting",
            form_type: "post_meeting",
            form_version: 1,
            meeting_number: 2,
            status: "submitted",
            current_step: 1,
            created_at: "2026-02-15T08:00:00.000Z",
            updated_at: "2026-02-15T08:10:00.000Z",
            submitted_at: "2026-02-15T08:10:00.000Z",
            answers: {},
          },
        ],
        goals: [
          {
            source_goal_id: "test-src-bob-goal-1",
            source_submission_id: "test-src-bob-goals",
            source_answer_question_key: "goal_one_sentence",
            kind: "primary",
            text: "Bob's imported historical goal.",
            success_criteria: null,
            target_date: null,
            status: "achieved",
            created_at: "2026-02-01T08:10:00.000Z",
            updated_at: "2026-02-01T08:10:00.000Z",
          },
        ],
        commitments: [
          {
            source_commitment_id: "test-src-bob-commitment-1",
            source_submission_id: "test-src-bob-post-meeting",
            source_answer_question_key: null,
            meeting_number: 2,
            action: "Bob's imported historical commitment.",
            due_on: "2026-02-20",
            done_criteria: null,
            status: "completed",
            created_at: "2026-02-15T08:10:00.000Z",
            updated_at: "2026-02-15T08:10:00.000Z",
          },
        ],
      },
    ],
    reconciliation_expectations: {
      participants: 1,
      form_submissions: 2,
      form_answers: 1,
      goals: 1,
      commitments: 1,
      unresolved_records: 0,
    },
  };
  return { ...base, ...overrides };
}

/** Deletes everything this test suite creates, in FK-safe order — leaves the shared seeded DB
 * exactly as it was found, the same discipline tests/integration/submit-and-retry.test.ts uses
 * for its own temporary fixtures. */
async function cleanupTestArtifacts() {
  const testSubmissions = await db
    .select({ id: formSubmissions.id })
    .from(formSubmissions)
    .where(like(formSubmissions.sourceSubmissionId, "test-src-%"));
  for (const s of testSubmissions) {
    await db.delete(formAnswers).where(eq(formAnswers.submissionId, s.id));
  }
  await db.delete(goals).where(like(goals.sourceGoalId, "test-src-%"));
  await db.delete(commitments).where(like(commitments.sourceCommitmentId, "test-src-%"));
  await db.delete(formSubmissions).where(like(formSubmissions.sourceSubmissionId, "test-src-%"));

  // The one form_assignment this suite creates fresh (post_meeting has none pre-seeded for the
  // historical cycle) — identify it by cycle + meeting + no other submissions left pointing at it.
  const [bobProfile] = await db.select().from(profiles).where(eq(profiles.email, "bob@example.test")).limit(1);
  const [bobMembership] = await db
    .select()
    .from(groupMemberships)
    .where(and(eq(groupMemberships.profileId, bobProfile.id), eq(groupMemberships.role, "participant")))
    .limit(1);
  const [historicalCycle] = await db
    .select()
    .from(cycles)
    .where(and(eq(cycles.groupId, bobMembership.groupId), eq(cycles.number, 0)))
    .limit(1);

  // The importer creates exactly one form_assignment fresh: (post_meeting v1, historical cycle,
  // meeting #2) — server/db/seed.ts never seeds a post_meeting assignment for this cycle, only a
  // goals one, so this composite key can only identify the assignment this test suite created.
  // Deleting it precisely (never a broad "required = true" filter, which would also match — and
  // destroy — the legitimate seeded goals assignment for the same cycle) keeps this cleanup safe
  // even if it runs against a long-lived shared dev database, not just a disposable one.
  const [historicalMeeting2] = await db
    .select()
    .from(meetings)
    .where(and(eq(meetings.cycleId, historicalCycle.id), eq(meetings.number, 2)))
    .limit(1);
  const [postMeetingVersion] = await db
    .select({ id: formVersions.id })
    .from(formVersions)
    .innerJoin(formTemplates, eq(formVersions.templateId, formTemplates.id))
    .where(and(eq(formTemplates.type, "post_meeting"), eq(formVersions.version, 1)))
    .limit(1);
  if (historicalMeeting2 && postMeetingVersion) {
    await db
      .delete(formAssignments)
      .where(
        and(
          eq(formAssignments.cycleId, historicalCycle.id),
          eq(formAssignments.meetingId, historicalMeeting2.id),
          eq(formAssignments.versionId, postMeetingVersion.id)
        )
      );
  }

  await db
    .delete(cycleEnrollments)
    .where(and(eq(cycleEnrollments.cycleId, historicalCycle.id), eq(cycleEnrollments.groupMembershipId, bobMembership.id)));
}

describe("historical-progress import (real seeded DB)", () => {
  let orgId: string;

  beforeAll(async () => {
    const [org] = await db.select({ id: organizations.id, name: organizations.name }).from(organizations).limit(1);
    orgId = org.id;
  });

  afterAll(async () => {
    await cleanupTestArtifacts();
  });

  it("creates Bob's historical enrollment, submissions, answers, goal and commitment; a second run is a no-op", async () => {
    const pkg = validateHistoricalProgressPackage(bobPackage());
    const [org] = await db.select({ id: organizations.id, name: organizations.name }).from(organizations).where(eq(organizations.id, orgId)).limit(1);

    const first = emptySummary();
    await run(pkg, db, org, first);
    expect(first.cycleEnrollmentsCreated).toBe(1);
    expect(first.submissionsCreated).toBe(2);
    expect(first.answersCreated).toBe(1);
    expect(first.goalsCreated).toBe(1);
    expect(first.commitmentsCreated).toBe(1);

    // Re-running the identical package must be idempotent — the exact rerun-safety property
    // HISTORICAL_PROGRESS_IMPORT.md requires ("prove it creates no duplicates").
    const second = emptySummary();
    await run(pkg, db, org, second);
    expect(second.cycleEnrollmentsCreated).toBe(0);
    expect(second.cycleEnrollmentsReused).toBe(1);
    expect(second.submissionsCreated).toBe(0);
    expect(second.submissionsAlreadyPresent).toBe(2);
    expect(second.goalsCreated).toBe(0);
    expect(second.goalsAlreadyPresent).toBe(1);
    expect(second.commitmentsCreated).toBe(0);
    expect(second.commitmentsAlreadyPresent).toBe(1);

    const [bobProfile] = await db.select().from(profiles).where(eq(profiles.email, "bob@example.test")).limit(1);
    const [bobMembership] = await db
      .select()
      .from(groupMemberships)
      .where(and(eq(groupMemberships.profileId, bobProfile.id), eq(groupMemberships.role, "participant")))
      .limit(1);
    const [historicalCycle] = await db
      .select()
      .from(cycles)
      .where(and(eq(cycles.groupId, bobMembership.groupId), eq(cycles.number, 0)))
      .limit(1);
    const [enrollment] = await db
      .select()
      .from(cycleEnrollments)
      .where(and(eq(cycleEnrollments.cycleId, historicalCycle.id), eq(cycleEnrollments.groupMembershipId, bobMembership.id)))
      .limit(1);
    expect(enrollment).toBeTruthy();

    const submissions = await db.select().from(formSubmissions).where(eq(formSubmissions.enrollmentId, enrollment.id));
    expect(submissions).toHaveLength(2);

    const goalRows = await db.select().from(goals).where(eq(goals.enrollmentId, enrollment.id));
    expect(goalRows).toHaveLength(1);
    expect(goalRows[0].sourceGoalId).toBe("test-src-bob-goal-1");

    const commitmentRows = await db.select().from(commitments).where(eq(commitments.enrollmentId, enrollment.id));
    expect(commitmentRows).toHaveLength(1);
    expect(commitmentRows[0].sourceCommitmentId).toBe("test-src-bob-commitment-1");

    // Same authorization boundary as every other enrollment — not a shortcut past
    // requireParticipantEnrollment, and Alice cannot reach Bob's imported history by id.
    const bobActor = await actorByEmail("bob@example.test");
    const authResult = await requireParticipantEnrollment(bobActor, enrollment.id);
    expect(authResult.enrollmentId).toBe(enrollment.id);

    const alice = await actorByEmail("alice@example.test");
    await expect(requireParticipantEnrollment(alice, enrollment.id)).rejects.toThrow(ForbiddenError);
  });

  it("refuses to import history for a participant with no existing profile (never creates one)", async () => {
    const template = bobPackage();
    const pkg = validateHistoricalProgressPackage({
      ...template,
      participants: [
        {
          ...template.participants[0],
          source_participant_id: "test-src-ghost",
          identity: { full_name: "Ghost Person", email: "ghost.person@example.test", phone: "+77010000077" },
        },
      ],
    });
    const [org] = await db.select({ id: organizations.id, name: organizations.name }).from(organizations).where(eq(organizations.id, orgId)).limit(1);

    // Wrapped in a transaction exactly like the real --apply path does, so a mid-way failure
    // (this one fails before any write) can never leave partial rows behind either way.
    await expect(db.transaction((tx) => run(pkg, tx, org, emptySummary()))).rejects.toThrow(
      /no profile found for email ghost\.person@example\.test/
    );
  });

  it("refuses an answer key that doesn't exist in the resolved form version (never silently dropped)", async () => {
    const template = bobPackage();
    const pkg = validateHistoricalProgressPackage({
      ...template,
      participants: [
        {
          ...template.participants[0],
          source_participant_id: "test-src-badkey",
          identity: { full_name: "Bob", email: "bob@example.test", phone: "+77010000005" },
          // A distinct (form_type, meeting_number) pair from every submission the first test
          // creates for Bob — otherwise this would collide with his real (assignment, enrollment)
          // unique constraint instead of exercising the bad-answer-key path at all.
          submissions: [
            {
              ...template.participants[0].submissions[0],
              source_submission_id: "test-src-badkey-submission",
              form_type: "weekly",
              meeting_number: 2,
              answers: { this_key_does_not_exist_anywhere: "value" },
            },
          ],
          goals: [],
          commitments: [],
        },
      ],
      reconciliation_expectations: { participants: 1, form_submissions: 1, form_answers: 1, goals: 0, commitments: 0, unresolved_records: 0 },
    });
    const [org] = await db.select({ id: organizations.id, name: organizations.name }).from(organizations).where(eq(organizations.id, orgId)).limit(1);

    // The importer inserts the submission row before validating its answer keys, so this must
    // run inside a transaction the way --apply does — otherwise a rejected import would still
    // leave a stray submission (with zero valid answers) sitting in the database.
    await expect(db.transaction((tx) => run(pkg, tx, org, emptySummary()))).rejects.toThrow(/does not exist in form version/);

    // Confirm the rollback actually happened — no orphaned "weekly" assignment/submission left.
    const stray = await db.select().from(formSubmissions).where(eq(formSubmissions.sourceSubmissionId, "test-src-badkey-submission"));
    expect(stray).toHaveLength(0);
  });

  it("refuses a target cycle that doesn't exist yet, instead of silently creating one", async () => {
    const pkg = validateHistoricalProgressPackage(bobPackage({ target: { group_number: 3, cycle_number: 999 } }));
    const [org] = await db.select({ id: organizations.id, name: organizations.name }).from(organizations).where(eq(organizations.id, orgId)).limit(1);

    await expect(db.transaction((tx) => run(pkg, tx, org, emptySummary()))).rejects.toThrow(/No cycle #999/);
  });
});
