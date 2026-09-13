// Cross-role reads (used by both the participant's own /cycle page and the facilitator's
// participant card) — kept separate from server/facilitator/queries.ts, which is specifically
// the facilitator-authorization-guarded composite views.
import { and, desc, eq, isNull, or } from "drizzle-orm";
import { db } from "../db/client";
import {
  commitments,
  paymentRecords,
  documents,
  meetings,
  formAssignments,
  formVersions,
  formTemplates,
  formSubmissions,
  cycleEnrollments,
  cycles,
} from "../db/schema";

export async function getCommitmentsForEnrollment(enrollmentId: string) {
  return db
    .select({
      id: commitments.id,
      action: commitments.action,
      dueOn: commitments.dueOn,
      doneCriteria: commitments.doneCriteria,
      status: commitments.status,
      meetingNumber: meetings.number,
    })
    .from(commitments)
    .innerJoin(meetings, eq(commitments.meetingId, meetings.id))
    .where(eq(commitments.enrollmentId, enrollmentId))
    .orderBy(meetings.number);
}

export async function getPaymentsForEnrollment(enrollmentId: string) {
  return db
    .select()
    .from(paymentRecords)
    .where(eq(paymentRecords.enrollmentId, enrollmentId))
    .orderBy(paymentRecords.createdAt);
}

export async function getDocumentsForCycle(cycleId: string, enrollmentId: string) {
  return db
    .select()
    .from(documents)
    .where(and(eq(documents.cycleId, cycleId), or(isNull(documents.enrollmentId), eq(documents.enrollmentId, enrollmentId))));
}

/** Every cycle this group membership has ever been enrolled in — the active one first (if any),
 * then completed/cancelled ones newest-first. Drives "Мой прогресс"'s past-cycles section so a
 * participant can see imported history from a cycle that predates the current system, not just
 * their one active cycle. A membership normally has one enrollment per cycle (unique constraint),
 * so this is at most one row per cycle. */
export async function getEnrollmentsForMembership(groupMembershipId: string) {
  const rows = await db
    .select({
      enrollmentId: cycleEnrollments.id,
      enrollmentStatus: cycleEnrollments.status,
      cycleId: cycles.id,
      cycleNumber: cycles.number,
      cycleStatus: cycles.status,
      cycleTimezone: cycles.timezone,
      cycleStartOn: cycles.startOn,
      cycleEndOn: cycles.endOn,
    })
    .from(cycleEnrollments)
    .innerJoin(cycles, eq(cycleEnrollments.cycleId, cycles.id))
    .where(eq(cycleEnrollments.groupMembershipId, groupMembershipId))
    .orderBy(desc(cycles.startOn));

  const active = rows.filter((r) => r.cycleStatus === "active");
  const rest = rows.filter((r) => r.cycleStatus !== "active");
  return [...active, ...rest];
}

/** Every assignment in the cycle with this participant's own submission state, if any —
 * the "previous progress" view: what they've done, what's a draft, what they haven't touched. */
export async function getSubmissionHistoryForEnrollment(cycleId: string, enrollmentId: string) {
  const rows = await db
    .select({
      assignmentId: formAssignments.id,
      formType: formTemplates.type,
      formName: formTemplates.name,
      meetingNumber: meetings.number,
      openAt: formAssignments.openAt,
      closeAt: formAssignments.closeAt,
      submissionId: formSubmissions.id,
      submissionStatus: formSubmissions.status,
      submittedAt: formSubmissions.submittedAt,
    })
    .from(formAssignments)
    .innerJoin(formVersions, eq(formAssignments.versionId, formVersions.id))
    .innerJoin(formTemplates, eq(formVersions.templateId, formTemplates.id))
    .leftJoin(meetings, eq(formAssignments.meetingId, meetings.id))
    .leftJoin(
      formSubmissions,
      and(eq(formSubmissions.assignmentId, formAssignments.id), eq(formSubmissions.enrollmentId, enrollmentId))
    )
    .where(eq(formAssignments.cycleId, cycleId));

  // point_a/goals (no meeting) first, then by meeting number, post_meeting before weekly within
  // the same meeting to match the real order they're actually filled in.
  const typeOrder: Record<string, number> = { point_a: 0, goals: 1, post_meeting: 2, weekly: 3, final: 4 };
  return rows.sort((a, b) => {
    const meetingDiff = (a.meetingNumber ?? -1) - (b.meetingNumber ?? -1);
    if (meetingDiff !== 0) return meetingDiff;
    return (typeOrder[a.formType] ?? 99) - (typeOrder[b.formType] ?? 99);
  });
}
