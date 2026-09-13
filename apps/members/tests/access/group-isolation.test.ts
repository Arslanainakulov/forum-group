import { describe, it, expect } from "vitest";
import { requireFacilitatorGroup } from "../../server/auth/authorize";
import { ForbiddenError } from "../../server/auth/errors";
import { actorByEmail, groupByNumber } from "../helpers/fixtures";

describe("facilitator group isolation (SEC-02)", () => {
  it("Facilitator A can access group #3 (their own group)", async () => {
    const facA = await actorByEmail("facilitator.a@example.test");
    const group3 = await groupByNumber(3);
    const result = await requireFacilitatorGroup(facA, group3.id);
    expect(result.groupId).toBe(group3.id);
  });

  it("Facilitator A cannot access group #7 (not assigned)", async () => {
    const facA = await actorByEmail("facilitator.a@example.test");
    const group7 = await groupByNumber(7);
    await expect(requireFacilitatorGroup(facA, group7.id)).rejects.toThrow(ForbiddenError);
  });

  it("Facilitator B can access group #7 but not group #3", async () => {
    const facB = await actorByEmail("facilitator.b@example.test");
    const group7 = await groupByNumber(7);
    const group3 = await groupByNumber(3);

    const result = await requireFacilitatorGroup(facB, group7.id);
    expect(result.groupId).toBe(group7.id);
    await expect(requireFacilitatorGroup(facB, group3.id)).rejects.toThrow(ForbiddenError);
  });

  it("a participant (not a facilitator) cannot pass the facilitator guard for their own group", async () => {
    const alice = await actorByEmail("alice@example.test");
    const group3 = await groupByNumber(3);
    await expect(requireFacilitatorGroup(alice, group3.id)).rejects.toThrow(ForbiddenError);
  });
});
