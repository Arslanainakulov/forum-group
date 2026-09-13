import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "../db/client";
import {
  groups,
  cycles,
  groupMemberships,
  profiles,
  cycleEnrollments,
  paymentRecords,
  formAssignments,
  formAssignmentOverrides,
  formSubmissions,
  formVersions,
  formTemplates,
  meetings,
  organizationMemberships,
} from "../db/schema";
import type { Actor } from "../auth/session";
import { ForbiddenError } from "../auth/errors";

/** Re-derives the organization that owns this group and requires the actor to admin it. */
export async function requireManagedGroup(actor: Actor, groupId: string) {
  const [group] = await db.select().from(groups).where(eq(groups.id, groupId)).limit(1);
  if (!group) throw new ForbiddenError("Group not found");

  const [membership] = await db
    .select()
    .from(organizationMemberships)
    .where(
      and(
        eq(organizationMemberships.organizationId, group.organizationId),
        eq(organizationMemberships.profileId, actor.profileId),
        eq(organizationMemberships.role, "admin"),
        eq(organizationMemberships.status, "active")
      )
    )
    .limit(1);
  if (!membership) throw new ForbiddenError("Not an admin of this organization");

  return group;
}

export async function getAdminRosterForGroup(groupId: string, cycleId: string | null) {
  // Was a sequential "1-2 queries per member" loop — with the DB in Singapore and the app's
  // functions in a different region (confirmed live 2026-08-06: this exact page took ~11s to
  // load for a 12-person group), every extra sequential round trip is real, measured latency,
  // not a rounding error. Batched to 3 queries total regardless of roster size: members, then
  // every enrollment for this cycle in one shot, then every payment for those enrollments in
  // one shot, joined in memory.
  // members and enrollmentRows don't depend on each other (the latter only needs cycleId) —
  // fetched in parallel rather than one-after-another.
  const [members, enrollmentRows] = await Promise.all([
    db
      .select({
        membershipId: groupMemberships.id,
        profileId: profiles.id,
        fullName: profiles.fullName,
        email: profiles.email,
        phone: profiles.phone,
        company: profiles.company,
        accessStatus: profiles.accessStatus,
      })
      .from(groupMemberships)
      .innerJoin(profiles, eq(groupMemberships.profileId, profiles.id))
      .where(and(eq(groupMemberships.groupId, groupId), eq(groupMemberships.role, "participant"))),
    cycleId
      ? db
          .select({ id: cycleEnrollments.id, groupMembershipId: cycleEnrollments.groupMembershipId })
          .from(cycleEnrollments)
          .where(eq(cycleEnrollments.cycleId, cycleId))
      : Promise.resolve([]),
  ]);

  const enrollmentByMembership = new Map<string, string>();
  for (const e of enrollmentRows) enrollmentByMembership.set(e.groupMembershipId, e.id);

  const paymentByEnrollment = new Map<string, { id: string; status: string }>();
  const enrollmentIds = [...enrollmentByMembership.values()];
  if (enrollmentIds.length > 0) {
    const paymentRows = await db
      .select({ id: paymentRecords.id, status: paymentRecords.status, enrollmentId: paymentRecords.enrollmentId, createdAt: paymentRecords.createdAt })
      .from(paymentRecords)
      .where(inArray(paymentRecords.enrollmentId, enrollmentIds))
      .orderBy(paymentRecords.createdAt);
    // Earliest per enrollment, matching the original per-member query's `.limit(1)` after
    // `orderBy(createdAt)` — first row wins, later ones for the same enrollment are ignored.
    for (const p of paymentRows) {
      if (!paymentByEnrollment.has(p.enrollmentId)) paymentByEnrollment.set(p.enrollmentId, { id: p.id, status: p.status });
    }
  }

  const roster = members.map((m) => {
    const enrollmentId = enrollmentByMembership.get(m.membershipId) ?? null;
    const payment = enrollmentId ? paymentByEnrollment.get(enrollmentId) : undefined;
    return { ...m, enrollmentId, paymentId: payment?.id ?? null, paymentStatus: payment?.status ?? null };
  });
  return roster;
}

export async function getAssignmentsForCycle(cycleId: string) {
  return db
    .select({
      assignmentId: formAssignments.id,
      openAt: formAssignments.openAt,
      closeAt: formAssignments.closeAt,
      meetingNumber: meetings.number,
      formType: formTemplates.type,
      formName: formTemplates.name,
    })
    .from(formAssignments)
    .innerJoin(formVersions, eq(formAssignments.versionId, formVersions.id))
    .innerJoin(formTemplates, eq(formVersions.templateId, formTemplates.id))
    .leftJoin(meetings, eq(formAssignments.meetingId, meetings.id))
    .where(eq(formAssignments.cycleId, cycleId))
    .orderBy(meetings.number);
}

/** Current per-participant overrides for every assignment in a cycle, keyed by enrollmentId. */
export async function getAssignmentOverridesForCycle(cycleId: string) {
  const rows = await db
    .select({
      enrollmentId: formAssignmentOverrides.enrollmentId,
      assignmentId: formAssignmentOverrides.assignmentId,
      forceAvailable: formAssignmentOverrides.forceAvailable,
      formName: formTemplates.name,
      meetingNumber: meetings.number,
    })
    .from(formAssignmentOverrides)
    .innerJoin(formAssignments, eq(formAssignmentOverrides.assignmentId, formAssignments.id))
    .innerJoin(formVersions, eq(formAssignments.versionId, formVersions.id))
    .innerJoin(formTemplates, eq(formVersions.templateId, formTemplates.id))
    .leftJoin(meetings, eq(formAssignments.meetingId, meetings.id))
    .where(eq(formAssignments.cycleId, cycleId));

  const byEnrollment = new Map<string, typeof rows>();
  for (const r of rows) {
    const list = byEnrollment.get(r.enrollmentId) ?? [];
    list.push(r);
    byEnrollment.set(r.enrollmentId, list);
  }
  return byEnrollment;
}

/**
 * Who has (and hasn't) filled which quiz, for every participant of a cycle at once — the data
 * behind the group page's completion matrix (requested 2026-08-06: admin had no way to see this
 * without opening each participant's card one at a time). One query for every assignment in the
 * cycle regardless of roster size; keyed enrollmentId → assignmentId → submission info, so the
 * page can look up "did person X submit quiz Y" in O(1) instead of scanning.
 */
export async function getSubmissionMatrixForCycle(cycleId: string) {
  const rows = await db
    .select({
      enrollmentId: formSubmissions.enrollmentId,
      assignmentId: formSubmissions.assignmentId,
      status: formSubmissions.status,
      submittedAt: formSubmissions.submittedAt,
    })
    .from(formSubmissions)
    .innerJoin(formAssignments, eq(formSubmissions.assignmentId, formAssignments.id))
    .where(eq(formAssignments.cycleId, cycleId));

  const byEnrollment = new Map<string, Map<string, { status: string; submittedAt: Date | null }>>();
  for (const r of rows) {
    const forEnrollment = byEnrollment.get(r.enrollmentId) ?? new Map();
    forEnrollment.set(r.assignmentId, { status: r.status, submittedAt: r.submittedAt });
    byEnrollment.set(r.enrollmentId, forEnrollment);
  }
  return byEnrollment;
}

export async function getActiveCycleForGroup(groupId: string) {
  const [cycle] = await db
    .select()
    .from(cycles)
    .where(and(eq(cycles.groupId, groupId), eq(cycles.status, "active")))
    .limit(1);
  return cycle ?? null;
}

/**
 * Per-group participant count + active cycle, for every group in an org at once — the data
 * behind the admin index's group cards (requested for the redesign: the bare group list gave
 * an admin no sense of "who's where" without clicking into each group). Same batching shape as
 * getAdminRosterForGroup: fetch all rows for every group in one query each, aggregate in memory
 * — two queries total regardless of how many groups the org has, not one pair per group.
 */
export async function getGroupsSummaryForOrg(groupIds: string[]) {
  const summary = new Map<string, { participantCount: number; activeCycle: { id: string; number: number } | null }>();
  for (const id of groupIds) summary.set(id, { participantCount: 0, activeCycle: null });
  if (groupIds.length === 0) return summary;

  const [memberships, activeCycles] = await Promise.all([
    db
      .select({ groupId: groupMemberships.groupId })
      .from(groupMemberships)
      .where(and(inArray(groupMemberships.groupId, groupIds), eq(groupMemberships.role, "participant"))),
    db
      .select({ id: cycles.id, groupId: cycles.groupId, number: cycles.number })
      .from(cycles)
      .where(and(inArray(cycles.groupId, groupIds), eq(cycles.status, "active"))),
  ]);

  for (const m of memberships) {
    const entry = summary.get(m.groupId);
    if (entry) entry.participantCount += 1;
  }
  for (const c of activeCycles) {
    const entry = summary.get(c.groupId);
    if (entry) entry.activeCycle = { id: c.id, number: c.number };
  }
  return summary;
}

/**
 * Re-derives the group (and its organization) that owns this enrollment and requires the actor
 * to admin that organization — the guard every admin-facing participant-detail route must call
 * before returning data. Mirrors server/facilitator/queries.ts's requireManagedEnrollment, but
 * org-admin-scoped instead of facilitator-of-group-scoped.
 */
export async function requireManagedEnrollmentForAdmin(actor: Actor, enrollmentId: string) {
  const [row] = await db
    .select({
      enrollmentId: cycleEnrollments.id,
      cycleId: cycleEnrollments.cycleId,
      groupId: cycles.groupId,
      profileId: profiles.id,
      fullName: profiles.fullName,
      email: profiles.email,
      accessStatus: profiles.accessStatus,
    })
    .from(cycleEnrollments)
    .innerJoin(cycles, eq(cycleEnrollments.cycleId, cycles.id))
    .innerJoin(groupMemberships, eq(cycleEnrollments.groupMembershipId, groupMemberships.id))
    .innerJoin(profiles, eq(groupMemberships.profileId, profiles.id))
    .where(eq(cycleEnrollments.id, enrollmentId))
    .limit(1);
  if (!row) throw new ForbiddenError("Enrollment not found");

  await requireManagedGroup(actor, row.groupId);
  return row;
}

export async function getSubmissionsForEnrollment(enrollmentId: string) {
  return db
    .select({
      submissionId: formSubmissions.id,
      status: formSubmissions.status,
      submittedAt: formSubmissions.submittedAt,
      updatedAt: formSubmissions.updatedAt,
      formType: formTemplates.type,
      formName: formTemplates.name,
    })
    .from(formSubmissions)
    .innerJoin(formAssignments, eq(formSubmissions.assignmentId, formAssignments.id))
    .innerJoin(formVersions, eq(formAssignments.versionId, formVersions.id))
    .innerJoin(formTemplates, eq(formVersions.templateId, formTemplates.id))
    .where(eq(formSubmissions.enrollmentId, enrollmentId))
    .orderBy(desc(formSubmissions.updatedAt));
}
