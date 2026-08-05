import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { eq, and } from "drizzle-orm";
import { db } from "../../server/db/client";
import {
  formTemplates,
  formVersions,
  formQuestions,
  formAssignments,
  formSubmissions,
  formAnswers,
  goals,
  cycleEnrollments,
} from "../../server/db/schema";
import { createSession, destroySession } from "../../server/auth/session";
import { SESSION_COOKIE_NAME } from "../../server/auth/cookies";
import { actorByEmail, enrollmentFor } from "../helpers/fixtures";

// saveAnswerAction/submitFormAction call requireAuthenticated() internally, which reads the
// session cookie via next/headers — unavailable outside a real Next.js request. Mocking the
// cookie jar to point at a real session (created below) lets these tests exercise the actual
// production code path end to end, not a stand-in.
let mockToken: string | undefined;
vi.mock("next/headers", () => ({
  cookies: () => ({
    get: (name: string) => (name === SESSION_COOKIE_NAME && mockToken ? { value: mockToken } : undefined),
    set: () => {},
    delete: () => {},
  }),
}));

// Imported after the mock is declared so the mocked module is in place first.
const { saveAnswerAction, submitFormAction } = await import("../../server/forms/actions");

describe("submit is idempotent against double-submit (real seeded data)", () => {
  let aliceToken: string;

  beforeAll(async () => {
    const alice = await actorByEmail("alice@example.test");
    aliceToken = await createSession(alice.profileId);
    mockToken = aliceToken;
  });

  afterAll(async () => {
    await destroySession(aliceToken);
  });

  it("submitting an already-submitted goals form again is a no-op, not a duplicate", async () => {
    mockToken = aliceToken;
    const aliceEnrollment = await enrollmentFor("alice@example.test", 3);

    const [goalsVersion] = await db
      .select({ versionId: formVersions.id })
      .from(formVersions)
      .innerJoin(formTemplates, eq(formVersions.templateId, formTemplates.id))
      .where(eq(formTemplates.type, "goals"))
      .limit(1);
    const [assignment] = await db
      .select({ id: formAssignments.id })
      .from(formAssignments)
      .where(eq(formAssignments.versionId, goalsVersion.versionId))
      .limit(1);
    const [submission] = await db
      .select({ id: formSubmissions.id, status: formSubmissions.status })
      .from(formSubmissions)
      .where(and(eq(formSubmissions.assignmentId, assignment.id), eq(formSubmissions.enrollmentId, aliceEnrollment)))
      .limit(1);
    expect(submission.status).toBe("submitted");

    const beforeCount = await db.select().from(goals).where(eq(goals.enrollmentId, aliceEnrollment));
    expect(beforeCount.length).toBe(1);

    const result1 = await submitFormAction(submission.id);
    const result2 = await submitFormAction(submission.id);
    expect(result1).toEqual({ ok: true });
    expect(result2).toEqual({ ok: true });

    const afterCount = await db.select().from(goals).where(eq(goals.enrollmentId, aliceEnrollment));
    expect(afterCount.length).toBe(1);
  });
});

describe("saveAnswerAction retry-safety and optimistic concurrency (isolated fixture)", () => {
  let tempAssignmentId: string;
  let tempSubmissionId: string;
  let questionId: string;
  let carolEnrollmentId: string;
  let carolToken: string;

  beforeAll(async () => {
    const carol = await actorByEmail("carol@example.test");
    carolToken = await createSession(carol.profileId);
    mockToken = carolToken;

    carolEnrollmentId = await enrollmentFor("carol@example.test", 7);

    const [goalsVersion] = await db
      .select({ versionId: formVersions.id })
      .from(formVersions)
      .innerJoin(formTemplates, eq(formVersions.templateId, formTemplates.id))
      .where(eq(formTemplates.type, "goals"))
      .limit(1);
    const [question] = await db
      .select({ id: formQuestions.id })
      .from(formQuestions)
      .where(and(eq(formQuestions.versionId, goalsVersion.versionId), eq(formQuestions.questionKey, "company_name")))
      .limit(1);
    questionId = question.id;

    // Carol's own cycle (group #7), from her enrollment.
    const [carolCycle] = await db
      .select({ cycleId: cycleEnrollments.cycleId })
      .from(cycleEnrollments)
      .where(eq(cycleEnrollments.id, carolEnrollmentId))
      .limit(1);

    const [assignment] = await db
      .insert(formAssignments)
      .values({ versionId: goalsVersion.versionId, cycleId: carolCycle.cycleId, required: true })
      .returning();
    tempAssignmentId = assignment.id;

    const [submission] = await db
      .insert(formSubmissions)
      .values({ assignmentId: tempAssignmentId, enrollmentId: carolEnrollmentId, status: "draft" })
      .returning();
    tempSubmissionId = submission.id;
  });

  afterAll(async () => {
    await db.delete(formAnswers).where(eq(formAnswers.submissionId, tempSubmissionId));
    await db.delete(formSubmissions).where(eq(formSubmissions.id, tempSubmissionId));
    await db.delete(formAssignments).where(eq(formAssignments.id, tempAssignmentId));
    await destroySession(carolToken);
  });

  it("saving the same value twice (a network retry) does not create a duplicate row", async () => {
    const r1 = await saveAnswerAction({ submissionId: tempSubmissionId, questionId, value: "Test Co", clientRevision: 0, step: 0 });
    expect(r1.ok).toBe(true);
    const rev1 = r1.ok ? r1.revision : -1;

    const r2 = await saveAnswerAction({
      submissionId: tempSubmissionId,
      questionId,
      value: "Test Co",
      clientRevision: rev1,
      step: 0,
    });
    expect(r2.ok).toBe(true);

    const rows = await db
      .select()
      .from(formAnswers)
      .where(and(eq(formAnswers.submissionId, tempSubmissionId), eq(formAnswers.questionId, questionId)));
    expect(rows.length).toBe(1);
    expect(rows[0].value).toBe("Test Co");
  });

  it("rejects a save based on a stale revision (lost a race to a newer write)", async () => {
    const current = await db
      .select({ revision: formAnswers.revision })
      .from(formAnswers)
      .where(and(eq(formAnswers.submissionId, tempSubmissionId), eq(formAnswers.questionId, questionId)))
      .limit(1);
    const currentRevision = current[0].revision;

    // Someone else's newer write.
    await saveAnswerAction({
      submissionId: tempSubmissionId,
      questionId,
      value: "Newer Co",
      clientRevision: currentRevision,
      step: 0,
    });

    // Our stale write, based on the revision from before that newer write.
    const staleResult = await saveAnswerAction({
      submissionId: tempSubmissionId,
      questionId,
      value: "Stale Co",
      clientRevision: currentRevision,
      step: 0,
    });
    expect(staleResult).toEqual({ ok: false, error: "conflict" });

    const rows = await db
      .select()
      .from(formAnswers)
      .where(and(eq(formAnswers.submissionId, tempSubmissionId), eq(formAnswers.questionId, questionId)));
    expect(rows[0].value).toBe("Newer Co"); // the stale write never landed
  });
});
