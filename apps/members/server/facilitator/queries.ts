import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "../db/client";
import {
  groups,
  cycles,
  meetings,
  groupMemberships,
  profiles,
  cycleEnrollments,
  paymentRecords,
  formSubmissions,
  formAssignments,
  formVersions,
  formTemplates,
} from "../db/schema";
import type { Actor } from "../auth/session";
import { requireFacilitatorGroup } from "../auth/authorize";
import { ForbiddenError } from "../auth/errors";

export async function getActiveCycleForGroup(groupId: string) {
  const [cycle] = await db
    .select()
    .from(cycles)
    .where(and(eq(cycles.groupId, groupId), eq(cycles.status, "active")))
    .limit(1);
  return cycle ?? null;
}

export type RosterEntry = {
  membershipId: string;
  enrollmentId: string | null;
  fullName: string;
  email: string;
  accessStatus: string;
  lastLoginAt: Date | null;
  paymentStatus: string | null;
};

export async function getRosterForGroup(groupId: string, cycleId: string | null): Promise<RosterEntry[]> {
  // Same fix as server/admin/queries.ts's getAdminRosterForGroup, same reason: this used to be a
  // sequential "1-2 queries per member" loop, which with the DB in a different region than the
  // app's functions turned into multi-second-plus page loads for a real-size roster. Batched to
  // 3 queries total regardless of roster size.
  const [members, enrollmentRows] = await Promise.all([
    db
      .select({
        membershipId: groupMemberships.id,
        profileId: profiles.id,
        fullName: profiles.fullName,
        email: profiles.email,
        accessStatus: profiles.accessStatus,
        lastLoginAt: profiles.lastLoginAt,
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
  const enrollmentByMembership = new Map(enrollmentRows.map((e) => [e.groupMembershipId, e.id]));

  const enrollmentIds = [...enrollmentByMembership.values()];
  const paymentByEnrollment = new Map<string, string>();
  if (enrollmentIds.length > 0) {
    const paymentRows = await db
      .select({ status: paymentRecords.status, enrollmentId: paymentRecords.enrollmentId, createdAt: paymentRecords.createdAt })
      .from(paymentRecords)
      .where(inArray(paymentRecords.enrollmentId, enrollmentIds))
      .orderBy(paymentRecords.createdAt);
    for (const p of paymentRows) {
      if (!paymentByEnrollment.has(p.enrollmentId)) paymentByEnrollment.set(p.enrollmentId, p.status);
    }
  }

  return members.map((m) => {
    const enrollmentId = enrollmentByMembership.get(m.membershipId) ?? null;
    return {
      membershipId: m.membershipId,
      enrollmentId,
      fullName: m.fullName,
      email: m.email,
      accessStatus: m.accessStatus,
      lastLoginAt: m.lastLoginAt,
      paymentStatus: enrollmentId ? paymentByEnrollment.get(enrollmentId) ?? null : null,
    };
  });
}

export async function getNextMeetingForCycle(cycleId: string) {
  const rows = await db.select().from(meetings).where(eq(meetings.cycleId, cycleId)).orderBy(meetings.number);
  const now = Date.now();
  return rows.find((m) => m.status !== "cancelled" && m.scheduledAt.getTime() >= now) ?? null;
}

/**
 * Re-derives the group that owns this enrollment and requires the actor to facilitate it —
 * the guard every facilitator-facing participant-detail route must call before returning data.
 */
export async function requireManagedEnrollment(actor: Actor, enrollmentId: string) {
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

  await requireFacilitatorGroup(actor, row.groupId);
  return row;
}

export async function getGroupById(groupId: string) {
  const [group] = await db.select().from(groups).where(eq(groups.id, groupId)).limit(1);
  return group ?? null;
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
