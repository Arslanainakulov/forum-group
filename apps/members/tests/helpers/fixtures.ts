// Reads the Slice A seed fixtures (Alice/Bob/Carol/Dave, groups #3/#7) by email/number —
// never hardcoded UUIDs, so `pnpm db:seed` can be re-run without breaking these tests.
import { eq, and } from "drizzle-orm";
import { db } from "../../server/db/client";
import { profiles, groups, groupMemberships, cycleEnrollments, cycles } from "../../server/db/schema";
import type { Actor } from "../../server/auth/session";

export async function actorByEmail(email: string): Promise<Actor> {
  const [row] = await db.select().from(profiles).where(eq(profiles.email, email)).limit(1);
  if (!row) throw new Error(`Fixture profile not found: ${email}. Did you run pnpm db:seed?`);
  return {
    profileId: row.id,
    fullName: row.fullName,
    email: row.email,
    phone: row.phone,
    mustChangePassword: row.mustChangePassword,
    company: row.company,
    termsAcceptedAt: row.termsAcceptedAt,
  };
}

export async function groupByNumber(number: number) {
  const [row] = await db.select().from(groups).where(eq(groups.number, number)).limit(1);
  if (!row) throw new Error(`Fixture group not found: #${number}. Did you run pnpm db:seed?`);
  return row;
}

export async function enrollmentFor(email: string, groupNumber: number) {
  const group = await groupByNumber(groupNumber);
  const [row] = await db
    .select({ enrollmentId: cycleEnrollments.id })
    .from(cycleEnrollments)
    .innerJoin(groupMemberships, eq(cycleEnrollments.groupMembershipId, groupMemberships.id))
    .innerJoin(profiles, eq(groupMemberships.profileId, profiles.id))
    .innerJoin(cycles, eq(cycleEnrollments.cycleId, cycles.id))
    .where(and(eq(profiles.email, email), eq(cycles.groupId, group.id)))
    .limit(1);
  if (!row) throw new Error(`Fixture enrollment not found: ${email} in group #${groupNumber}`);
  return row.enrollmentId;
}
