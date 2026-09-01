// Data layer for the per-participant weekly PDF report (server/reports/weeklyReportPdf.tsx
// renders it). Deliberately reads directly by question KEY (or, for the one field where the key
// itself changed — see statusPerCommitmentQuestion below — by question TYPE), not by iterating
// all questions: this report has a fixed, known layout, unlike the generic submission viewer.
//
// Rewritten 2026-09-01 (bug fix): the previous version of this file read the OLD, pre-2026-08-18
// weekly.ts question keys (self_satisfaction, what_promised, week_main_result, next_week_focus,
// week_insight, needs_deep_dive, deep_dive_reason). Those keys no longer exist on the current
// weekly form — questionByKey.get(key) always returned undefined for them, so the PDF silently
// showed "—"/nothing for those fields on every new-version submission, and none of the actual
// new content (last_commitments, goal_progress_pct, business_scan, attention_zone,
// group_request_type) was read at all. This version's field list matches weekly.ts's CURRENT
// questions — see that file for the source of truth on what the form actually asks.
//
// Second pass, same day: that rewrite over-corrected — it dropped the old-version fields
// entirely instead of keeping them as a fallback, so a real participant's older, already-
// SUBMITTED weekly reports (Группа 1's Абай, meetings 3-5, all still legitimately on the
// pre-redesign form version — nothing was retroactively repointed, confirmed by checking that
// every submission's answers still match its own assignment's current version) started looking
// mostly blank too: the commitments box (old version's structured status lookup lives under the
// key commitment_status, not last_commitments — reading "last_commitments" on an old submission
// silently hit a completely different, unrelated question of type dynamic_commitment_list
// instead), the header's self-assessment stat (self_satisfaction, dropped with no replacement),
// and "Главный инсайт недели" (week_insight, dropped with nothing shown in its place) all went
// silently empty even though the real answers are still sitting in the DB. Old-only fields below
// (selfSatisfaction/weekInsight/needsDeepDive/deepDiveReason) are EMPTY/null on a current-version
// submission (those questions don't exist there) — weeklyReportPdf.tsx only shows them when
// present, so this changes nothing for new-version submissions.
import { and, eq, inArray } from "drizzle-orm";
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
  commitments,
  cycleEnrollments,
  groupMemberships,
  profiles,
} from "../db/schema";
import { formatAnswerForDisplay } from "../forms/displayAnswer";
import { getPreviousWeeklyScaleValue, getGoalMetricsForEnrollment } from "../forms/queries";

export type CommitmentStatusRow = { action: string; status: string };
export type ZoneScanEntry = { key: string; name: string; value: number | null };

export type WeeklyReportData = {
  participantName: string;
  company: string | null;
  energyLevel: number | null;
  goalProgressPct: number | null;
  previousGoalProgressPct: number | null;
  primaryGoalText: string | null;
  meetingNumber: number | null;
  meetingDate: Date | null;
  submittedAt: Date | null;
  // "Что обещал" — last_commitments, split by the commitment's own category (falls back to
  // "business" for a pre-2026-08-18 commitment that predates the category column — same
  // convention QuizFields.tsx uses when rendering the live quiz).
  businessCommitments: CommitmentStatusRow[];
  personalCommitments: CommitmentStatusRow[];
  // Old-version-only (weekly.ts pre-2026-08-18) — EMPTY/null whenever this submission's own
  // version doesn't have the question, which is every current-version submission.
  selfSatisfaction: number | null;
  weekInsight: string;
  needsDeepDive: string;
  deepDiveReason: string;
  whatDid: string;
  whatNotDid: string;
  weeklyProgress: number | null;
  // Formatted "Название (юнит): значение" lines, one per leading metric that actually has a
  // target defined on the goal — not the bare {metric_1: "7"} the raw answer stores.
  metrics: string;
  businessScan: ZoneScanEntry[];
  businessScanMin: number;
  businessScanMax: number;
  attentionZone: string;
  attentionZoneReason: string;
  weekBlocker: string;
  blockerAttempts: string;
  groupRequest: string;
  groupRequestType: string;
  bodyAndRoutine: string;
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
    return formatAnswerForDisplay(v, q.type, q.config);
  }

  function rawValue(key: string): unknown {
    const q = questionByKey.get(key);
    if (!q) return undefined;
    return answerByQuestionId.get(q.id);
  }

  function scaleValue(key: string): number | null {
    const v = rawValue(key);
    return typeof v === "number" ? v : null;
  }

  // "Что обещал" — found by TYPE (status_per_commitment), not a fixed key name: the new weekly
  // form calls this question last_commitments, but the pre-2026-08-18 version has the same
  // { [commitmentId]: status } answer shape under commitment_status instead (last_commitments
  // still exists on that version too, but as a different, unrelated question type,
  // dynamic_commitment_list — reading it as if it were the status map returned garbage keys that
  // matched no real commitment, which is why this box went blank for older submissions). Keyed
  // against actual commitments rows (not "latest commitments for the enrollment" — that's a
  // live-quiz concept that can drift after the fact; a submitted answer already names the exact
  // commitment IDs it was rated against, so look those up directly).
  const statusPerCommitmentQuestion = questionRows.find((q) => q.type === "status_per_commitment");
  const commitmentStatusById = statusPerCommitmentQuestion
    ? ((answerByQuestionId.get(statusPerCommitmentQuestion.id) as Record<string, string> | undefined) ?? {})
    : {};
  const commitmentIds = Object.keys(commitmentStatusById);
  const commitmentRows = commitmentIds.length > 0
    ? await db
        .select({ id: commitments.id, action: commitments.action, category: commitments.category })
        .from(commitments)
        .where(inArray(commitments.id, commitmentIds))
    : [];
  const businessCommitments: CommitmentStatusRow[] = [];
  const personalCommitments: CommitmentStatusRow[] = [];
  for (const row of commitmentRows) {
    const status = commitmentStatusById[row.id];
    if (!status) continue;
    const entry = { action: row.action, status };
    if (row.category === "personal") personalCommitments.push(entry);
    else businessCommitments.push(entry); // null/"business" both fall here — see schema.ts comment
  }

  // Метрики: format the raw { metric_1: "7" } answer against the goal's own metric definitions
  // (name/unit), the same source page.tsx threads into the live quiz's "Твои показатели"
  // question — a bare key/value pair means nothing to a reader without the metric's name.
  const [previousGoalProgressPct, metricDefs] = await Promise.all([
    getPreviousWeeklyScaleValue(enrollmentId, submissionId, "goal_progress_pct"),
    getGoalMetricsForEnrollment(enrollmentId),
  ]);
  const rawMetricValues = (rawValue("metric_values") as Record<string, string> | undefined) ?? {};
  const metricLines = metricDefs
    .map((m) => {
      const v = rawMetricValues[m.key];
      if (v === undefined || v === null || String(v).trim() === "") return null;
      return `${m.name}${m.unit ? ` (${m.unit})` : ""}: ${v}`;
    })
    .filter((l): l is string => l !== null);
  const metrics = metricLines.length > 0 ? metricLines.join("\n") : EMPTY;

  // Бизнес-скан — zone definitions (key/name/min/max) come off this submission's own question
  // row config, not a static import of weekly.ts: that keeps a historical submission on an older
  // form version (e.g. Группа 1 meeting 12, deliberately left on the pre-redesign version) safe
  // — it simply has no business_scan question row at all, and this reads back an empty list.
  const businessScanQuestion = questionByKey.get("business_scan");
  const zoneDefs = Array.isArray(businessScanQuestion?.config?.zones)
    ? (businessScanQuestion!.config!.zones as { key: string; name: string }[])
    : [];
  const businessScanMin = typeof businessScanQuestion?.config?.min === "number" ? (businessScanQuestion!.config!.min as number) : 1;
  const businessScanMax = typeof businessScanQuestion?.config?.max === "number" ? (businessScanQuestion!.config!.max as number) : 10;
  const rawZoneValues = (rawValue("business_scan") as Record<string, number> | undefined) ?? {};
  const businessScan: ZoneScanEntry[] = zoneDefs.map((z) => ({
    key: z.key,
    name: z.name,
    value: typeof rawZoneValues[z.key] === "number" ? rawZoneValues[z.key] : null,
  }));

  return {
    participantName: participant?.fullName ?? EMPTY,
    company: participant?.company ?? null,
    energyLevel: scaleValue("energy_level"),
    goalProgressPct: scaleValue("goal_progress_pct"),
    previousGoalProgressPct,
    primaryGoalText: primaryGoal?.text ?? null,
    meetingNumber: meeting?.number ?? null,
    meetingDate: meeting?.scheduledAt ?? null,
    submittedAt: submission.submittedAt,
    businessCommitments,
    personalCommitments,
    selfSatisfaction: scaleValue("self_satisfaction"),
    weekInsight: text("week_insight"),
    needsDeepDive: text("needs_deep_dive"),
    deepDiveReason: text("deep_dive_reason"),
    whatDid: text("what_did"),
    whatNotDid: text("what_not_did"),
    weeklyProgress: scaleValue("weekly_progress"),
    metrics,
    businessScan,
    businessScanMin,
    businessScanMax,
    attentionZone: text("attention_zone"),
    attentionZoneReason: text("attention_zone_reason"),
    weekBlocker: text("week_blocker"),
    blockerAttempts: text("blocker_attempts"),
    groupRequest: text("group_request_sentence"),
    groupRequestType: text("group_request_type"),
    bodyAndRoutine: text("body_and_routine"),
  };
}
