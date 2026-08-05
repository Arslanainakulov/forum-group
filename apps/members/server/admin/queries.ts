import { and, desc, eq } from "drizzle-orm";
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
  const members = await db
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
    .where(and(eq(groupMemberships.groupId, groupId), eq(groupMemberships.role, "participant")));

  const roster = [];
  for (const m of members) {
    let enrollmentId: string | null = null;
    let paymentId: string | null = null;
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
          .select({ id: paymentRecords.id, status: paymentRecords.status })
          .from(paymentRecords)
          .where(eq(paymentRecords.enrollmentId, enrollment.id))
          .orderBy(paymentRecords.createdAt)
          .limit(1);
        paymentId = payment?.id ?? null;
        paymentStatus = payment?.status ?? null;
      }
    }
    roster.push({ ...m, enrollmentId, paymentId, paymentStatus });
  }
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

export async function getActiveCycleForGroup(groupId: string) {
  const [cycle] = await db
    .select()
    .from(cycles)
    .where(and(eq(cycles.groupId, groupId), eq(cycles.status, "active")))
    .limit(1);
  return cycle ?? null;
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
