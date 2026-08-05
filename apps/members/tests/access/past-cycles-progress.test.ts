import { describe, it, expect } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "../../server/db/client";
import { groupMemberships, profiles, cycles } from "../../server/db/schema";
import { requireParticipantEnrollment } from "../../server/auth/authorize";
import { ForbiddenError } from "../../server/auth/errors";
import { getEnrollmentsForMembership } from "../../server/domain/queries";
import { actorByEmail, enrollmentFor } from "../helpers/fixtures";

async function membershipIdFor(email: string, groupNumber: number) {
  const [row] = await db
    .select({ id: groupMemberships.id })
    .from(groupMemberships)
    .innerJoin(profiles, eq(groupMemberships.profileId, profiles.id))
    .where(eq(profiles.email, email))
    .limit(1);
  if (!row) throw new Error(`membership not found for ${email}`);
  void groupNumber;
  return row.id;
}

describe("past cycles on 'Мой прогресс' (historical-progress import display contract)", () => {
  it("Alice sees both her active cycle and her completed (imported) cycle, active first", async () => {
    const aliceMembership = await membershipIdFor("alice@example.test", 3);
    const rows = await getEnrollmentsForMembership(aliceMembership);

    expect(rows.length).toBeGreaterThanOrEqual(2);
    expect(rows[0].cycleStatus).toBe("active");
    expect(rows.some((r) => r.cycleStatus === "completed")).toBe(true);
  });

  it("Bob (no historical cycle) sees only his active cycle", async () => {
    const bobMembership = await membershipIdFor("bob@example.test", 3);
    const rows = await getEnrollmentsForMembership(bobMembership);

    expect(rows).toHaveLength(1);
    expect(rows[0].cycleStatus).toBe("active");
  });

  it("Alice's historical enrollment passes the same ownership check as her active one", async () => {
    const alice = await actorByEmail("alice@example.test");
    const aliceMembership = await membershipIdFor("alice@example.test", 3);
    const rows = await getEnrollmentsForMembership(aliceMembership);
    const historical = rows.find((r) => r.cycleStatus === "completed");
    if (!historical) throw new Error("expected a seeded historical cycle for Alice");

    const result = await requireParticipantEnrollment(alice, historical.enrollmentId);
    expect(result.enrollmentId).toBe(historical.enrollmentId);
  });

  it("Bob cannot access Alice's historical enrollment by id", async () => {
    const bob = await actorByEmail("bob@example.test");
    const aliceMembership = await membershipIdFor("alice@example.test", 3);
    const rows = await getEnrollmentsForMembership(aliceMembership);
    const historical = rows.find((r) => r.cycleStatus === "completed");
    if (!historical) throw new Error("expected a seeded historical cycle for Alice");

    await expect(requireParticipantEnrollment(bob, historical.enrollmentId)).rejects.toThrow(ForbiddenError);
  });

  it("the seeded historical cycle is marked completed, not silently relabeled active", async () => {
    const aliceMembership = await membershipIdFor("alice@example.test", 3);
    const rows = await getEnrollmentsForMembership(aliceMembership);
    const historical = rows.find((r) => r.cycleStatus === "completed");
    if (!historical) throw new Error("expected a seeded historical cycle for Alice");

    const [cycleRow] = await db.select().from(cycles).where(eq(cycles.id, historical.cycleId)).limit(1);
    expect(cycleRow.status).toBe("completed");
    expect(cycleRow.number).not.toBe(1); // must not collide with the active cycle's number
  });

  it("enrollmentFor helper still finds Alice's active-cycle enrollment (regression check)", async () => {
    const id = await enrollmentFor("alice@example.test", 3);
    expect(id).toBeTruthy();
  });
});
