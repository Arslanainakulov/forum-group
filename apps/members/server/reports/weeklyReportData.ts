// Data layer for the per-participant weekly PDF report (server/reports/weeklyReportPdf.tsx
// renders it). Deliberately reads directly by question KEY, not by iterating all questions —
// this report has a fixed, known layout, unlike the generic submission viewer.
import { and, eq } from "drizzle-orm";
import { db } from "../db/client";
import {
  formSubmissions,
  formAssignments,
  formVersions,
  formTemplates,
  formQuestions,
  formAnswers,
  meetings,
  goals,
  cycleEnrollments,
  groupMemberships,
  profiles,
} from "../db/schema";
import { formatAnswerForDisplay } from "../forms/displayAnswer";

export type WeeklyReportData = {
  participantName: string;
  company: string | null;
  selfSatisfaction: number | null;
  energyLevel: number | null;
  primaryGoalText: string | null;
  meetingNumber: number | null;
  meetingDate: Date | null;
  submittedAt: Date | null;
  whatPromised: string;
  whatDid: string;
  whatNotDid: string;
  weekMainResult: string;
  nextWeekFocus: string;
  weekBlocker: string;
  groupRequest: string;
  metrics: string;
  bodyAndRoutine: string;
  weekInsight: string;
  needsDeepDive: string;
  deepDiveReason: string;
};

export const EMPTY = "—";

/**
 * Loads everything the weekly PDF report needs for one submission, or null if the submission
 * doesn't exist, isn't a "weekly" type, or isn't submitted yet (a draft's answers are still
 * changing — same "only a submitted form is worth a stable report" rule as the answer viewer
 * pages already apply). Callers still must authorize the enrollment themselves (this function
 * takes submissionId + enrollmentId as a pair and scopes to both, same as the viewer pages, but
 * doesn't itself check who's asking).
 */
export async function getWeeklyReportData(submissionId: string, enrollmentId: string): Promise<WeeklyReportData | null> {
  const [submission] = await db
    .select({
      id: formSubmissions.id,
      status: formSubmissions.status,
      submittedAt: formSubmissions.submittedAt,
      versionId: formAssignments.versionId,
      formType: formTemplates.type,
      meetingId: formAssignments.meetingId,
    })
    .from(formSubmissions)
    .innerJoin(formAssignments, eq(formSubmissions.assignmentId, formAssignments.id))
    .innerJoin(formVersions, eq(formAssignments.versionId, formVersions.id))
    .innerJoin(formTemplates, eq(formVersions.templateId, formTemplates.id))
    .where(and(eq(formSubmissions.id, submissionId), eq(formSubmissions.enrollmentId, enrollmentId)))
    .limit(1);

  if (!submission || submission.formType !== "weekly" || submission.status !== "submitted") return null;

  const [[meeting], [primaryGoal], [participant], questionRows, answerRows] = await Promise.all([
    submission.meetingId ? db.select().from(meetings).where(eq(meetings.id, submission.meetingId)).limit(1) : Promise.resolve([null]),
    db.select({ text: goals.text }).from(goals).where(and(eq(goals.enrollmentId, enrollmentId), eq(goals.kind, "primary"))).limit(1),
    db
      .select({ fullName: profiles.fullName, company: profiles.company })
      .from(cycleEnrollments)
      .innerJoin(groupMemberships, eq(cycleEnrollments.groupMembershipId, groupMemberships.id))
      .innerJoin(profiles, eq(groupMemberships.profileId, profiles.id))
      .where(eq(cycleEnrollments.id, enrollmentId))
      .limit(1),
    db.select().from(formQuestions).where(eq(formQuestions.versionId, submission.versionId)),
    db.select({ questionId: formAnswers.questionId, value: formAnswers.value }).from(formAnswers).where(eq(formAnswers.submissionId, submissionId)),
  ]);

  const questionByKey = new Map(questionRows.map((q) => [q.questionKey, q]));
  const answerByQuestionId = new Map(answerRows.map((a) => [a.questionId, a.value]));

  function text(key: string): string {
    const q = questionByKey.get(key);
    if (!q) return EMPTY;
    const v = answerByQuestionId.get(q.id);
    if (v === undefined) return EMPTY;
    return formatAnswerForDisplay(v, q.type);
  }

  function scaleValue(key: string): number | null {
    const q = questionByKey.get(key);
    if (!q) return null;
    const v = answerByQuestionId.get(q.id);
    return typeof v === "number" ? v : null;
  }

  // Метрики: prefer the proper structured field (dynamic_metric_inputs, tied to the goal's own
  // defined metrics) when a participant answered it — the normal case going forward. Historical
  // Группа 2 submissions (imported before that mechanism had any metrics to attach to) instead
  // have the same free-text metrics parked in week_main_result — fall back to that only when
  // metric_values itself has nothing.
  const metricValues = text("metric_values");
  const usingWeekMainResultAsMetricsFallback = metricValues === EMPTY;
  const metrics = usingWeekMainResultAsMetricsFallback ? text("week_main_result") : metricValues;
  // When week_main_result is standing in for missing metrics (historical import only — see
  // above), it isn't actually an answer to "Главный результат недели" and showing it again under
  // that label would just duplicate the Метрики cell with a misleading caption. Real submissions
  // never hit this: metric_values and week_main_result are two independently-answered questions.
  const weekMainResult = usingWeekMainResultAsMetricsFallback ? EMPTY : text("week_main_result");

  return {
    participantName: participant?.fullName ?? EMPTY,
    company: participant?.company ?? null,
    selfSatisfaction: scaleValue("self_satisfaction"),
    energyLevel: scaleValue("energy_level"),
    primaryGoalText: primaryGoal?.text ?? null,
    meetingNumber: meeting?.number ?? null,
    meetingDate: meeting?.scheduledAt ?? null,
    submittedAt: submission.submittedAt,
    whatPromised: text("what_promised"),
    whatDid: text("what_did"),
    whatNotDid: text("what_not_did"),
    weekMainResult,
    nextWeekFocus: text("next_week_focus"),
    weekBlocker: text("week_blocker"),
    groupRequest: text("group_request_sentence"),
    metrics,
    bodyAndRoutine: text("body_and_routine"),
    weekInsight: text("week_insight"),
    needsDeepDive: text("needs_deep_dive"),
    deepDiveReason: text("deep_dive_reason"),
  };
}
