import { eq } from "drizzle-orm";
import { db } from "../db/client";
import {
  cycles,
  groups,
  meetings,
  cycleEnrollments,
  groupMemberships,
  profiles,
  goals,
  commitments,
  paymentRecords,
  formSubmissions,
  formAssignments,
  formTemplates,
  formVersions,
} from "../db/schema";

/**
 * Structured export of a cycle's key domain data (OPS-01) — deliberately NOT a raw dump of
 * every form answer. Only the already-projected canonical records (goals, commitments,
 * payment status) plus roster and submission status, matching the data-minimization
 * principle in 09-security-and-privacy-kz.md. No credentials, tokens, or session data.
 */
export async function buildCycleExport(cycleId: string) {
  const [cycle] = await db.select().from(cycles).where(eq(cycles.id, cycleId)).limit(1);
  if (!cycle) return null;

  const [group] = await db.select().from(groups).where(eq(groups.id, cycle.groupId)).limit(1);
  const meetingRows = await db.select().from(meetings).where(eq(meetings.cycleId, cycleId)).orderBy(meetings.number);

  const enrollments = await db
    .select({
      enrollmentId: cycleEnrollments.id,
      fullName: profiles.fullName,
      email: profiles.email,
      accessStatus: profiles.accessStatus,
    })
    .from(cycleEnrollments)
    .innerJoin(groupMemberships, eq(cycleEnrollments.groupMembershipId, groupMemberships.id))
    .innerJoin(profiles, eq(groupMemberships.profileId, profiles.id))
    .where(eq(cycleEnrollments.cycleId, cycleId));

  const participants = [];
  for (const e of enrollments) {
    const [goal] = await db
      .select({ text: goals.text, targetDate: goals.targetDate, status: goals.status })
      .from(goals)
      .where(eq(goals.enrollmentId, e.enrollmentId))
      .limit(1);
    const participantCommitments = await db
      .select({ action: commitments.action, dueOn: commitments.dueOn, status: commitments.status, meetingId: commitments.meetingId })
      .from(commitments)
      .where(eq(commitments.enrollmentId, e.enrollmentId));
    const payments = await db
      .select({ amount: paymentRecords.amount, currency: paymentRecords.currency, status: paymentRecords.status, dueOn: paymentRecords.dueOn })
      .from(paymentRecords)
      .where(eq(paymentRecords.enrollmentId, e.enrollmentId));
    const submissions = await db
      .select({ status: formSubmissions.status, submittedAt: formSubmissions.submittedAt, formType: formTemplates.type })
      .from(formSubmissions)
      .innerJoin(formAssignments, eq(formSubmissions.assignmentId, formAssignments.id))
      .innerJoin(formVersions, eq(formAssignments.versionId, formVersions.id))
      .innerJoin(formTemplates, eq(formVersions.templateId, formTemplates.id))
      .where(eq(formSubmissions.enrollmentId, e.enrollmentId));

    participants.push({
      fullName: e.fullName,
      email: e.email,
      accessStatus: e.accessStatus,
      goal: goal ?? null,
      commitments: participantCommitments,
      payments,
      submissions,
    });
  }

  return {
    exportedAt: new Date().toISOString(),
    group: { number: group?.number, name: group?.name },
    cycle: { number: cycle.number, startOn: cycle.startOn, timezone: cycle.timezone, status: cycle.status },
    meetings: meetingRows.map((m) => ({ number: m.number, scheduledAt: m.scheduledAt, topic: m.topic, status: m.status })),
    participants,
  };
}
