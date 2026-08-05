import { and, desc, eq } from "drizzle-orm";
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
  const members = await db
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
    .where(and(eq(groupMemberships.groupId, groupId), eq(groupMemberships.role, "participant")));

  const roster: RosterEntry[] = [];
  for (const m of members) {
    let enrollmentId: string | null = null;
    let paymentStatus: string | null = null;
    if (cycleId) {
      const [enrollment] = await db
        .select({ id: cycleEnrollments.id })
        .from(cycleEnrollments)
        .where(and(eq(cycleEnrollments.cycleId, cycleId), eq(cycleEnrollments.groupMembershipId, m.membershipId)))
        .limit(1);
      if (enrollment) {
        enrollmentId = enrollment.id;
        const [payment] = await db
          .select({ status: paymentRecords.status })
          .from(paymentRecords)
          .where(eq(paymentRecords.enrollmentId, enrollment.id))
          .orderBy(paymentRecords.createdAt)
          .limit(1);
        paymentStatus = payment?.status ?? null;
      }
    }
    roster.push({
      membershipId: m.membershipId,
      enrollmentId,
      fullName: m.fullName,
      email: m.email,
      accessStatus: m.accessStatus,
      lastLoginAt: m.lastLoginAt,
      paymentStatus,
    });
  }
  return roster;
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
