import { eq, inArray } from "drizzle-orm";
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

  // Was 4 queries PER enrollment (goal, commitments, payments, submissions), sequentially — for a
  // 12-person group that's ~48 round trips back-to-back, each paying the full cross-region
  // latency: the single slowest page/endpoint in the app before this fix. Batched to 4 queries
  // total regardless of roster size, using inArray + grouping in memory.
  const enrollmentIds = enrollments.map((e) => e.enrollmentId);
  const [goalRows, commitmentRows, paymentRows, submissionRows] =
    enrollmentIds.length > 0
      ? await Promise.all([
          db
            .select({ enrollmentId: goals.enrollmentId, text: goals.text, targetDate: goals.targetDate, status: goals.status })
            .from(goals)
            .where(inArray(goals.enrollmentId, enrollmentIds)),
          db
            .select({
              enrollmentId: commitments.enrollmentId,
              action: commitments.action,
              dueOn: commitments.dueOn,
              status: commitments.status,
              meetingId: commitments.meetingId,
            })
            .from(commitments)
            .where(inArray(commitments.enrollmentId, enrollmentIds)),
          db
            .select({
              enrollmentId: paymentRecords.enrollmentId,
              amount: paymentRecords.amount,
              currency: paymentRecords.currency,
              status: paymentRecords.status,
              dueOn: paymentRecords.dueOn,
            })
            .from(paymentRecords)
            .where(inArray(paymentRecords.enrollmentId, enrollmentIds)),
          db
            .select({
              enrollmentId: formSubmissions.enrollmentId,
              status: formSubmissions.status,
              submittedAt: formSubmissions.submittedAt,
              formType: formTemplates.type,
            })
            .from(formSubmissions)
            .innerJoin(formAssignments, eq(formSubmissions.assignmentId, formAssignments.id))
            .innerJoin(formVersions, eq(formAssignments.versionId, formVersions.id))
            .innerJoin(formTemplates, eq(formVersions.templateId, formTemplates.id))
            .where(inArray(formSubmissions.enrollmentId, enrollmentIds)),
        ])
      : [[], [], [], []];

  const goalByEnrollment = new Map(goalRows.map((g) => [g.enrollmentId, g]));
  const commitmentsByEnrollment = new Map<string, typeof commitmentRows>();
  for (const c of commitmentRows) {
    const list = commitmentsByEnrollment.get(c.enrollmentId) ?? [];
    list.push(c);
    commitmentsByEnrollment.set(c.enrollmentId, list);
  }
  const paymentsByEnrollment = new Map<string, typeof paymentRows>();
  for (const p of paymentRows) {
    const list = paymentsByEnrollment.get(p.enrollmentId) ?? [];
    list.push(p);
    paymentsByEnrollment.set(p.enrollmentId, list);
  }
  const submissionsByEnrollment = new Map<string, typeof submissionRows>();
  for (const s of submissionRows) {
    const list = submissionsByEnrollment.get(s.enrollmentId) ?? [];
    list.push(s);
    submissionsByEnrollment.set(s.enrollmentId, list);
  }

  const participants = enrollments.map((e) => {
    const goal = goalByEnrollment.get(e.enrollmentId);
    return {
      fullName: e.fullName,
      email: e.email,
      accessStatus: e.accessStatus,
      goal: goal ? { text: goal.text, targetDate: goal.targetDate, status: goal.status } : null,
      commitments: (commitmentsByEnrollment.get(e.enrollmentId) ?? []).map(({ enrollmentId: _enrollmentId, ...rest }) => rest),
      payments: (paymentsByEnrollment.get(e.enrollmentId) ?? []).map(({ enrollmentId: _enrollmentId, ...rest }) => rest),
      submissions: (submissionsByEnrollment.get(e.enrollmentId) ?? []).map(({ enrollmentId: _enrollmentId, ...rest }) => rest),
    };
  });

  return {
    exportedAt: new Date().toISOString(),
    group: { number: group?.number, name: group?.name },
    cycle: { number: cycle.number, startOn: cycle.startOn, timezone: cycle.timezone, status: cycle.status },
    meetings: meetingRows.map((m) => ({ number: m.number, scheduledAt: m.scheduledAt, topic: m.topic, status: m.status })),
    participants,
  };
}
