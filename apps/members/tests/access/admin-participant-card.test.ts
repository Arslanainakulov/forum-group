import { describe, it, expect } from "vitest";
import { requireManagedEnrollmentForAdmin } from "../../server/admin/queries";
import { ForbiddenError } from "../../server/auth/errors";
import { actorByEmail, enrollmentFor } from "../helpers/fixtures";

describe("admin participant-submissions isolation (new: server/admin/queries.ts)", () => {
  it("the org admin can open Alice's submissions (group #3, same org)", async () => {
    const admin = await actorByEmail("admin@example.test");
    const aliceEnrollment = await enrollmentFor("alice@example.test", 3);
    const result = await requireManagedEnrollmentForAdmin(admin, aliceEnrollment);
    expect(result.email).toBe("alice@example.test");
  });

  it("the org admin can also open Carol's submissions (group #7, same org — admin is org-wide, not group-scoped)", async () => {
    const admin = await actorByEmail("admin@example.test");
    const carolEnrollment = await enrollmentFor("carol@example.test", 7);
    const result = await requireManagedEnrollmentForAdmin(admin, carolEnrollment);
    expect(result.email).toBe("carol@example.test");
  });

  it("a facilitator (not an org admin) cannot use the admin guard, even for their own group", async () => {
    const facA = await actorByEmail("facilitator.a@example.test");
    const aliceEnrollment = await enrollmentFor("alice@example.test", 3);
    await expect(requireManagedEnrollmentForAdmin(facA, aliceEnrollment)).rejects.toThrow(ForbiddenError);
  });

  it("a participant cannot open another participant's submissions via this guard", async () => {
    const alice = await actorByEmail("alice@example.test");
    const bobEnrollment = await enrollmentFor("bob@example.test", 3);
    await expect(requireManagedEnrollmentForAdmin(alice, bobEnrollment)).rejects.toThrow(ForbiddenError);
  });

  it("rejects a nonexistent enrollment id", async () => {
    const admin = await actorByEmail("admin@example.test");
    await expect(
      requireManagedEnrollmentForAdmin(admin, "00000000-0000-0000-0000-000000000000")
    ).rejects.toThrow(ForbiddenError);
  });
});
