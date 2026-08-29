import { and, desc, eq } from "drizzle-orm";
import { db } from "../db/client";
import {
  formAssignments,
  formAssignmentOverrides,
  formVersions,
  formTemplates,
  formQuestions,
  formSubmissions,
  formAnswers,
  cycles,
  groupMemberships,
  cycleEnrollments,
  commitments,
  goals,
} from "../db/schema";
import type { Actor } from "../auth/session";
import { requireParticipantEnrollment } from "../auth/authorize";
import { classifyAssignmentStatus, type AssignmentStatus } from "../next-action/status";

export type FormQuestion = {
  id: string;
  key: string;
  order: number;
  type: string;
  text: string;
  required: boolean;
  config: Record<string, unknown>;
};

export type FormContext = {
  assignmentId: string;
  enrollmentId: string;
  formType: string;
  formName: string;
  meetingId: string | null;
  timezone: string;
  openAt: Date | null;
  closeAt: Date | null;
  latePolicy: string;
  questions: FormQuestion[];
  submission: { id: string; status: string; currentStep: number } | null;
  answers: Record<string, unknown>;
  answerRevisions: Record<string, number>;
  status: AssignmentStatus;
};

/**
 * Everything a form page needs, already authorization-checked: re-derives the actor's own
 * enrollment for this assignment's cycle server-side, never trusting the assignment id alone.
 * Returns null if the assignment doesn't exist or the actor has no active participant
 * membership in its group — both cases render the same "not found" to the caller.
 */
export async function loadFormContext(actor: Actor, assignmentId: string): Promise<FormContext | null> {
  const [row] = await db
    .select({
      assignmentId: formAssignments.id,
      meetingId: formAssignments.meetingId,
      openAt: formAssignments.openAt,
      closeAt: formAssignments.closeAt,
      latePolicy: formAssignments.latePolicy,
      versionId: formAssignments.versionId,
      cycleId: formAssignments.cycleId,
      formType: formTemplates.type,
      formName: formTemplates.name,
      groupId: cycles.groupId,
      timezone: cycles.timezone,
    })
    .from(formAssignments)
    .innerJoin(formVersions, eq(formAssignments.versionId, formVersions.id))
    .innerJoin(formTemplates, eq(formVersions.templateId, formTemplates.id))
    .innerJoin(cycles, eq(formAssignments.cycleId, cycles.id))
    .where(eq(formAssignments.id, assignmentId))
    .limit(1);
  if (!row) return null;

  const [membership] = await db
    .select({ id: groupMemberships.id })
    .from(groupMemberships)
    .where(
      and(
        eq(groupMemberships.groupId, row.groupId),
        eq(groupMemberships.profileId, actor.profileId),
        eq(groupMemberships.role, "participant"),
        eq(groupMemberships.status, "active")
      )
    )
    .limit(1);
  if (!membership) return null;

  const [enrollment] = await db
    .select({ id: cycleEnrollments.id })
    .from(cycleEnrollments)
    .where(and(eq(cycleEnrollments.cycleId, row.cycleId), eq(cycleEnrollments.groupMembershipId, membership.id)))
    .limit(1);
  if (!enrollment) return null;

  await requireParticipantEnrollment(actor, enrollment.id);

  // questionRows/submission/override only need row.versionId/assignmentId/enrollment.id, already
  // known — none of them depend on each other, so one round trip instead of three sequential
  // ones. answerRows is the one real dependency (needs submission.id), fetched right after.
  const [questionRows, [submission], [override]] = await Promise.all([
    db.select().from(formQuestions).where(eq(formQuestions.versionId, row.versionId)).orderBy(formQuestions.order),
    db
      .select({ id: formSubmissions.id, status: formSubmissions.status, currentStep: formSubmissions.currentStep })
      .from(formSubmissions)
      .where(and(eq(formSubmissions.assignmentId, assignmentId), eq(formSubmissions.enrollmentId, enrollment.id)))
      .limit(1),
    db
      .select({ forceAvailable: formAssignmentOverrides.forceAvailable })
      .from(formAssignmentOverrides)
      .where(and(eq(formAssignmentOverrides.assignmentId, assignmentId), eq(formAssignmentOverrides.enrollmentId, enrollment.id)))
      .limit(1),
  ]);

  const answers: Record<string, unknown> = {};
  const answerRevisions: Record<string, number> = {};
  if (submission) {
    const answerRows = await db
      .select({ questionId: formAnswers.questionId, value: formAnswers.value, revision: formAnswers.revision })
      .from(formAnswers)
      .where(eq(formAnswers.submissionId, submission.id));
    for (const a of answerRows) {
      answers[a.questionId] = a.value;
      answerRevisions[a.questionId] = a.revision;
    }
  }

  const status = classifyAssignmentStatus({
    openAt: row.openAt,
    closeAt: row.closeAt,
    submissionStatus: (submission?.status as "draft" | "submitted" | "reopened" | undefined) ?? null,
    now: new Date(),
    override: override?.forceAvailable,
  });

  return {
    assignmentId: row.assignmentId,
    enrollmentId: enrollment.id,
    formType: row.formType,
    formName: row.formName,
    meetingId: row.meetingId,
    timezone: row.timezone,
    openAt: row.openAt,
    closeAt: row.closeAt,
    latePolicy: row.latePolicy,
    questions: questionRows.map((q) => ({
      id: q.id,
      key: q.questionKey,
      order: q.order,
      type: q.type,
      text: q.text,
      required: q.required,
      config: (q.config as Record<string, unknown>) ?? {},
    })),
    submission: submission ?? null,
    answers,
    answerRevisions,
    status,
  };
}

/** Only call once status has been confirmed fillable (available/draft/overdue-allowed). */
export async function getOrCreateSubmission(assignmentId: string, enrollmentId: string) {
  const [existing] = await db
    .select()
    .from(formSubmissions)
    .where(and(eq(formSubmissions.assignmentId, assignmentId), eq(formSubmissions.enrollmentId, enrollmentId)))
    .limit(1);
  if (existing) return existing;

  const [created] = await db
    .insert(formSubmissions)
    .values({ assignmentId, enrollmentId, status: "draft", currentStep: 0 })
    .onConflictDoNothing({ target: [formSubmissions.assignmentId, formSubmissions.enrollmentId] })
    .returning();
  if (created) return created;

  // Lost a create race against ourselves (e.g. two tabs) — the unique constraint means a row
  // now exists; fetch it instead of erroring.
  const [row] = await db
    .select()
    .from(formSubmissions)
    .where(and(eq(formSubmissions.assignmentId, assignmentId), eq(formSubmissions.enrollmentId, enrollmentId)))
    .limit(1);
  return row;
}

/**
 * The two commitments (one 'business', one 'personal' — see server/db/schema.ts's comment on
 * commitments.category) created by the participant's most recent post_meeting submission, not
 * "every commitment with status='open' ever" (the pre-2026-08-18 behavior): status is never
 * actually updated anywhere in this codebase once a commitment is created (grep confirms —
 * only its DB default sets it), so filtering on it alone would show every commitment from
 * every past meeting forever instead of just last time's two. "Most recent" is the meeting
 * tied to this enrollment's newest commitment row, not "the newest N meetings' worth" — one
 * post_meeting submission creates commitments for exactly one meetingId.
 */
export async function getLatestCommitmentsForEnrollment(enrollmentId: string) {
  const [latest] = await db
    .select({ meetingId: commitments.meetingId })
    .from(commitments)
    .where(eq(commitments.enrollmentId, enrollmentId))
    .orderBy(desc(commitments.createdAt))
    .limit(1);
  if (!latest) return [];

  return db
    .select({
      id: commitments.id,
      action: commitments.action,
      dueOn: commitments.dueOn,
      doneCriteria: commitments.doneCriteria,
      category: commitments.category,
    })
    .from(commitments)
    .where(and(eq(commitments.enrollmentId, enrollmentId), eq(commitments.meetingId, latest.meetingId)));
}

type MetricDefinition = { key: string; name: string; unit: string; target: string | null };

export async function getGoalMetricsForEnrollment(enrollmentId: string): Promise<MetricDefinition[]> {
  const [goal] = await db
    .select({ sourceSubmissionId: goals.sourceSubmissionId })
    .from(goals)
    .where(and(eq(goals.enrollmentId, enrollmentId), eq(goals.kind, "primary")))
    .limit(1);
  if (!goal?.sourceSubmissionId) return [];

  const allMetricRows = await db
    .select({ key: formQuestions.questionKey, value: formAnswers.value })
    .from(formAnswers)
    .innerJoin(formQuestions, eq(formAnswers.questionId, formQuestions.id))
    .where(eq(formAnswers.submissionId, goal.sourceSubmissionId));

  const metrics: MetricDefinition[] = [];
  for (const r of allMetricRows) {
    if (!["metric_1", "metric_2", "metric_3"].includes(r.key)) continue;
    const v = r.value as { name?: string; unit?: string; weeklyTargetValue?: string } | null;
    if (v?.name) metrics.push({ key: r.key, name: v.name, unit: v.unit ?? "", target: v.weeklyTargetValue || null });
  }
  return metrics;
}

/**
 * The submissionId of this enrollment's most recently SUBMITTED weekly report before
 * `excludeSubmissionId` (the in-progress one) — null on the very first weekly report of a
 * cycle. Shared by both "previous value" lookups below so there's exactly one definition of
 * "the prior week" instead of two queries that could quietly disagree.
 */
async function findPreviousWeeklySubmissionId(enrollmentId: string, excludeSubmissionId: string): Promise<string | null> {
  const rows = await db
    .select({ id: formSubmissions.id, submittedAt: formSubmissions.submittedAt })
    .from(formSubmissions)
    .innerJoin(formAssignments, eq(formSubmissions.assignmentId, formAssignments.id))
    .innerJoin(formVersions, eq(formAssignments.versionId, formVersions.id))
    .innerJoin(formTemplates, eq(formVersions.templateId, formTemplates.id))
    .where(
      and(
        eq(formSubmissions.enrollmentId, enrollmentId),
        eq(formTemplates.type, "weekly"),
        eq(formSubmissions.status, "submitted")
      )
    )
    .orderBy(desc(formSubmissions.submittedAt));

  const previous = rows.find((r) => r.id !== excludeSubmissionId);
  return previous?.id ?? null;
}

/** Numeric answer (e.g. goal_progress_pct) from last week's weekly report, or null if there
 * wasn't one yet or it wasn't a number — the caller (the goal-progress scale question) treats
 * null as "no history to show", not an error. */
export async function getPreviousWeeklyScaleValue(
  enrollmentId: string,
  excludeSubmissionId: string,
  questionKey: string
): Promise<number | null> {
  const previousId = await findPreviousWeeklySubmissionId(enrollmentId, excludeSubmissionId);
  if (!previousId) return null;

  const [row] = await db
    .select({ value: formAnswers.value })
    .from(formAnswers)
    .innerJoin(formQuestions, eq(formAnswers.questionId, formQuestions.id))
    .where(and(eq(formAnswers.submissionId, previousId), eq(formQuestions.questionKey, questionKey)))
    .limit(1);
  return typeof row?.value === "number" ? row.value : null;
}

/** Last week's metric_values answer ({ metric_1: "7", ... }), for showing "Прошлая неделя: 7"
 * next to each leading indicator. Empty object (not null) when there's no prior week, so
 * callers can index it the same way either way without a null check. */
export async function getPreviousMetricValues(enrollmentId: string, excludeSubmissionId: string): Promise<Record<string, string>> {
  const previousId = await findPreviousWeeklySubmissionId(enrollmentId, excludeSubmissionId);
  if (!previousId) return {};

  const [row] = await db
    .select({ value: formAnswers.value })
    .from(formAnswers)
    .innerJoin(formQuestions, eq(formAnswers.questionId, formQuestions.id))
    .where(and(eq(formAnswers.submissionId, previousId), eq(formQuestions.questionKey, "metric_values")))
    .limit(1);
  return (row?.value as Record<string, string> | undefined) ?? {};
}
