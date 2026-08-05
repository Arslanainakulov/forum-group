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
  cycleEnrollments,
  cycles,
} from "../../server/db/schema";
import { createSession, destroySession } from "../../server/auth/session";
import { SESSION_COOKIE_NAME } from "../../server/auth/cookies";
import { actorByEmail, enrollmentFor } from "../helpers/fixtures";

// Same real-session-cookie mocking approach as tests/integration/submit-and-retry.test.ts.
let mockToken: string | undefined;
vi.mock("next/headers", () => ({
  cookies: () => ({
    get: (name: string) => (name === SESSION_COOKIE_NAME && mockToken ? { value: mockToken } : undefined),
    set: () => {},
    delete: () => {},
  }),
}));

const { saveAnswerAction, submitFormAction } = await import("../../server/forms/actions");
const { getOrCreateSubmission } = await import("../../server/forms/queries");
const { setAssignmentAvailabilityAction } = await import("../../server/admin/actions");

function dummyAnswerFor(type: string, config: Record<string, unknown> | undefined): unknown {
  switch (type) {
    case "long_text":
    case "short_text":
      return "Тестовый ответ для проверки Анкеты 5.";
    case "single_choice": {
      const options = Array.isArray(config?.options) ? (config!.options as string[]) : [];
      return options[0] ?? "да";
    }
    case "scale":
      return typeof config?.min === "number" ? config.min : 1;
    case "number_or_money":
      return "100";
    default:
      return "тест";
  }
}

describe("Анкета 5 (final/NPS) can actually be filled and submitted end-to-end", () => {
  let bobToken: string;
  let adminToken: string;
  let carolToken: string;
  let tempAssignmentId: string | null = null;
  let tempSubmissionId: string | null = null;

  beforeAll(async () => {
    const bob = await actorByEmail("bob@example.test");
    const admin = await actorByEmail("admin@example.test");
    const carol = await actorByEmail("carol@example.test");
    bobToken = await createSession(bob.profileId);
    adminToken = await createSession(admin.profileId);
    carolToken = await createSession(carol.profileId);
  });

  afterAll(async () => {
    if (tempSubmissionId) await db.delete(formAnswers).where(eq(formAnswers.submissionId, tempSubmissionId));
    if (tempSubmissionId) await db.delete(formSubmissions).where(eq(formSubmissions.id, tempSubmissionId));
    if (tempAssignmentId) await db.delete(formAssignments).where(eq(formAssignments.id, tempAssignmentId));
    await destroySession(bobToken);
    await destroySession(adminToken);
    await destroySession(carolToken);
  });

  it("Bob can fill every required question and submit; a resubmit is idempotent", async () => {
    const [finalVersion] = await db
      .select({ versionId: formVersions.id })
      .from(formVersions)
      .innerJoin(formTemplates, eq(formVersions.templateId, formTemplates.id))
      .where(eq(formTemplates.type, "final"))
      .limit(1);
    expect(finalVersion).toBeTruthy();

    const [assignment] = await db
      .select({ id: formAssignments.id })
      .from(formAssignments)
      .where(eq(formAssignments.versionId, finalVersion.versionId))
      .limit(1);
    expect(assignment).toBeTruthy();

    // Admin opens it — proves the same open/close mechanism the group page's button uses works
    // for this new form type too, not just the four that shipped earlier.
    mockToken = adminToken;
    const openResult = await setAssignmentAvailabilityAction(assignment.id, "open");
    expect(openResult).toEqual({ ok: true });

    mockToken = bobToken;
    const bobEnrollment = await enrollmentFor("bob@example.test", 3);

    // Idempotent across repeated `pnpm test` runs against the same (not-reseeded-every-time)
    // database: if an earlier run already submitted this, start from a clean slate rather than
    // hitting "already_submitted" while trying to fill a fresh copy.
    const [existing] = await db
      .select({ id: formSubmissions.id })
      .from(formSubmissions)
      .where(and(eq(formSubmissions.assignmentId, assignment.id), eq(formSubmissions.enrollmentId, bobEnrollment)))
      .limit(1);
    if (existing) {
      await db.delete(formAnswers).where(eq(formAnswers.submissionId, existing.id));
      await db.delete(formSubmissions).where(eq(formSubmissions.id, existing.id));
    }

    const submission = await getOrCreateSubmission(assignment.id, bobEnrollment);
    expect(submission).toBeTruthy();

    const questions = await db.select().from(formQuestions).where(eq(formQuestions.versionId, finalVersion.versionId));
    const requiredAnswerable = questions.filter(
      (q) => q.required && q.type !== "system_field" && q.type !== "read_only_text"
    );
    expect(requiredAnswerable.length).toBeGreaterThan(20); // sanity: this really is the big form, not a stub

    let revision = 0;
    for (const q of requiredAnswerable) {
      const result = await saveAnswerAction({
        submissionId: submission.id,
        questionId: q.id,
        value: dummyAnswerFor(q.type, q.config as Record<string, unknown> | undefined),
        clientRevision: revision,
        step: q.order,
      });
      expect(result.ok).toBe(true);
    }

    const first = await submitFormAction(submission.id);
    expect(first).toEqual({ ok: true });
    const second = await submitFormAction(submission.id); // idempotent retry, same contract as every other form
    expect(second).toEqual({ ok: true });

    const [stored] = await db.select().from(formSubmissions).where(eq(formSubmissions.id, submission.id)).limit(1);
    expect(stored.status).toBe("submitted");

    const answerCount = await db.select().from(formAnswers).where(eq(formAnswers.submissionId, submission.id));
    expect(answerCount.length).toBe(requiredAnswerable.length);
  });

  it("refuses to submit while a required question is still unanswered, naming it (not silently accepted)", async () => {
    const [finalVersion] = await db
      .select({ versionId: formVersions.id })
      .from(formVersions)
      .innerJoin(formTemplates, eq(formVersions.templateId, formTemplates.id))
      .where(eq(formTemplates.type, "final"))
      .limit(1);

    // Group #7 has no final assignment seeded — create a throwaway one against Carol's own
    // cycle so this doesn't touch Bob's already-submitted assignment above.
    const carolEnrollment = await enrollmentFor("carol@example.test", 7);
    const [carolCycle] = await db
      .select({ cycleId: cycleEnrollments.cycleId })
      .from(cycleEnrollments)
      .where(eq(cycleEnrollments.id, carolEnrollment))
      .limit(1);
    const [cycleRow] = await db.select().from(cycles).where(eq(cycles.id, carolCycle.cycleId)).limit(1);

    const [assignment] = await db
      .insert(formAssignments)
      .values({ versionId: finalVersion.versionId, cycleId: cycleRow.id, required: true })
      .returning();
    tempAssignmentId = assignment.id;

    mockToken = carolToken;
    const submission = await getOrCreateSubmission(assignment.id, carolEnrollment);
    tempSubmissionId = submission.id;

    const questions = await db.select().from(formQuestions).where(eq(formQuestions.versionId, finalVersion.versionId));
    const requiredAnswerable = questions.filter(
      (q) => q.required && q.type !== "system_field" && q.type !== "read_only_text"
    );
    // Answer every required question except the last one.
    for (const q of requiredAnswerable.slice(0, -1)) {
      const result = await saveAnswerAction({
        submissionId: submission.id,
        questionId: q.id,
        value: dummyAnswerFor(q.type, q.config as Record<string, unknown> | undefined),
        clientRevision: 0,
        step: q.order,
      });
      expect(result.ok).toBe(true);
    }

    const result = await submitFormAction(submission.id);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors).toContain(requiredAnswerable[requiredAnswerable.length - 1].questionKey);
    }

    const [stored] = await db.select().from(formSubmissions).where(eq(formSubmissions.id, submission.id)).limit(1);
    expect(stored.status).toBe("draft"); // never silently marked submitted
  });

  it("Bob cannot reach Carol's incomplete final submission (isolation holds for this new form type too)", async () => {
    expect(tempSubmissionId).toBeTruthy();
    mockToken = bobToken;
    const result = await submitFormAction(tempSubmissionId!);
    expect(result).toEqual({ ok: false, errors: ["forbidden"] });
  });
});
