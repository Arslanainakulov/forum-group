import { describe, it, expect } from "vitest";
import { requireManagedEnrollment } from "../../server/facilitator/queries";
import { ForbiddenError } from "../../server/auth/errors";
import { actorByEmail, enrollmentFor } from "../helpers/fixtures";

describe("facilitator participant-card isolation", () => {
  it("Facilitator A can open Alice's card (their own group)", async () => {
    const facA = await actorByEmail("facilitator.a@example.test");
    const aliceEnrollment = await enrollmentFor("alice@example.test", 3);
    const result = await requireManagedEnrollment(facA, aliceEnrollment);
    expect(result.email).toBe("alice@example.test");
  });

  it("Facilitator A cannot open Carol's card (group #7, not assigned)", async () => {
    const facA = await actorByEmail("facilitator.a@example.test");
    const carolEnrollment = await enrollmentFor("carol@example.test", 7);
    await expect(requireManagedEnrollment(facA, carolEnrollment)).rejects.toThrow(ForbiddenError);
  });

  it("a participant cannot open another participant's card via this guard", async () => {
    const alice = await actorByEmail("alice@example.test");
    const bobEnrollment = await enrollmentFor("bob@example.test", 3);
    await expect(requireManagedEnrollment(alice, bobEnrollment)).rejects.toThrow(ForbiddenError);
  });

  it("rejects a nonexistent enrollment id", async () => {
    const facA = await actorByEmail("facilitator.a@example.test");
    await expect(
      requireManagedEnrollment(facA, "00000000-0000-0000-0000-000000000000")
    ).rejects.toThrow(ForbiddenError);
  });
});
