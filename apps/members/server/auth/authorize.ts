import { and, eq } from "drizzle-orm";
import { db } from "../db/client";
import {
  cycleEnrollments,
  groupMemberships,
  groups,
  organizationMemberships,
  organizations,
  cycles,
} from "../db/schema";
import type { Actor } from "./session";
import { ForbiddenError } from "./errors";

/**
 * Every server mutation/query that touches participant, facilitator, or admin data must
 * go through one of these — never trust an enrollment/group/organization id from the
 * client without re-deriving access from the actor's own memberships server-side.
 */

export async function getActorRoles(actor: Actor) {
  const [participantAndFacilitator, admin] = await Promise.all([
    db
      .select({
        membershipId: groupMemberships.id,
        groupId: groupMemberships.groupId,
        role: groupMemberships.role,
        status: groupMemberships.status,
        groupNumber: groups.number,
        groupName: groups.name,
      })
      .from(groupMemberships)
      .innerJoin(groups, eq(groupMemberships.groupId, groups.id))
      .where(and(eq(groupMemberships.profileId, actor.profileId), eq(groupMemberships.status, "active"))),
    db
      .select({ organizationId: organizationMemberships.organizationId, organizationName: organizations.name })
      .from(organizationMemberships)
      .innerJoin(organizations, eq(organizationMemberships.organizationId, organizations.id))
      .where(
        and(
          eq(organizationMemberships.profileId, actor.profileId),
          eq(organizationMemberships.role, "admin"),
          eq(organizationMemberships.status, "active")
        )
      ),
  ]);

  return {
    participantGroups: participantAndFacilitator.filter((m) => m.role === "participant"),
    facilitatorGroups: participantAndFacilitator.filter((m) => m.role === "facilitator"),
    adminOrganizations: admin,
  };
}

export async function requireParticipantEnrollment(actor: Actor, enrollmentId: string) {
  const rows = await db
    .select({
      enrollmentId: cycleEnrollments.id,
      enrollmentStatus: cycleEnrollments.status,
      cycleId: cycleEnrollments.cycleId,
      membershipProfileId: groupMemberships.profileId,
      membershipRole: groupMemberships.role,
      membershipStatus: groupMemberships.status,
    })
    .from(cycleEnrollments)
    .innerJoin(groupMemberships, eq(cycleEnrollments.groupMembershipId, groupMemberships.id))
    .where(eq(cycleEnrollments.id, enrollmentId))
    .limit(1);

  const row = rows[0];
  if (
    !row ||
    row.membershipProfileId !== actor.profileId ||
    row.membershipRole !== "participant" ||
    row.membershipStatus !== "active" ||
    row.enrollmentStatus !== "active"
  ) {
    throw new ForbiddenError("Not your enrollment");
  }

  return row;
}

export async function requireFacilitatorGroup(actor: Actor, groupId: string) {
  const rows = await db
    .select()
    .from(groupMemberships)
    .where(
      and(
        eq(groupMemberships.groupId, groupId),
        eq(groupMemberships.profileId, actor.profileId),
        eq(groupMemberships.role, "facilitator"),
        eq(groupMemberships.status, "active")
      )
    )
    .limit(1);

  const row = rows[0];
  if (!row) throw new ForbiddenError("Not the facilitator of this group");
  return row;
}

/** Resolves a cycle to its group, then requires the actor to facilitate that group. */
export async function requireFacilitatorCycle(actor: Actor, cycleId: string) {
  const rows = await db.select().from(cycles).where(eq(cycles.id, cycleId)).limit(1);
  const cycle = rows[0];
  if (!cycle) throw new ForbiddenError("Cycle not found");
  await requireFacilitatorGroup(actor, cycle.groupId);
  return cycle;
}

export async function requireAdminOrg(actor: Actor, organizationId: string) {
  const rows = await db
    .select()
    .from(organizationMemberships)
    .where(
      and(
        eq(organizationMemberships.organizationId, organizationId),
        eq(organizationMemberships.profileId, actor.profileId),
        eq(organizationMemberships.role, "admin"),
        eq(organizationMemberships.status, "active")
      )
    )
    .limit(1);

  const row = rows[0];
  if (!row) throw new ForbiddenError("Not an admin of this organization");
  return row;
}
