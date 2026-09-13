import { describe, it, expect } from "vitest";
import { requireParticipantEnrollment } from "../../server/auth/authorize";
import { ForbiddenError } from "../../server/auth/errors";
import { actorByEmail, enrollmentFor } from "../helpers/fixtures";

describe("participant data isolation (SEC-01)", () => {
  it("Alice can access her own enrollment", async () => {
    const alice = await actorByEmail("alice@example.test");
    const aliceEnrollment = await enrollmentFor("alice@example.test", 3);
    const result = await requireParticipantEnrollment(alice, aliceEnrollment);
    expect(result.enrollmentId).toBe(aliceEnrollment);
  });

  it("Alice cannot access Bob's enrollment by id", async () => {
    const alice = await actorByEmail("alice@example.test");
    const bobEnrollment = await enrollmentFor("bob@example.test", 3);
    await expect(requireParticipantEnrollment(alice, bobEnrollment)).rejects.toThrow(ForbiddenError);
  });

  it("Bob cannot access Alice's enrollment by id", async () => {
    const bob = await actorByEmail("bob@example.test");
    const aliceEnrollment = await enrollmentFor("alice@example.test", 3);
    await expect(requireParticipantEnrollment(bob, aliceEnrollment)).rejects.toThrow(ForbiddenError);
  });

  it("a participant in group #3 cannot access a group #7 participant's enrollment", async () => {
    const alice = await actorByEmail("alice@example.test");
    const carolEnrollment = await enrollmentFor("carol@example.test", 7);
    await expect(requireParticipantEnrollment(alice, carolEnrollment)).rejects.toThrow(ForbiddenError);
  });

  it("rejects a random/nonexistent enrollment id", async () => {
    const alice = await actorByEmail("alice@example.test");
    await expect(
      requireParticipantEnrollment(alice, "00000000-0000-0000-0000-000000000000")
    ).rejects.toThrow(ForbiddenError);
  });
});
