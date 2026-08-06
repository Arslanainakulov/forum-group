import { and, eq } from "drizzle-orm";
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

export async function getOpenCommitmentsForEnrollment(enrollmentId: string) {
  return db
    .select({ id: commitments.id, action: commitments.action, dueOn: commitments.dueOn, doneCriteria: commitments.doneCriteria })
    .from(commitments)
    .where(and(eq(commitments.enrollmentId, enrollmentId), eq(commitments.status, "open")))
    .orderBy(commitments.dueOn);
}

type MetricDefinition = { key: string; name: string; unit: string };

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
    const v = r.value as { name?: string; unit?: string } | null;
    if (v?.name) metrics.push({ key: r.key, name: v.name, unit: v.unit ?? "" });
  }
  return metrics;
}
