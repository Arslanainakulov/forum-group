import { describe, it, expect, afterAll } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "../../server/db/client";
import { organizations, organizationMemberships, profiles } from "../../server/db/schema";
import { requireAdminOrg } from "../../server/auth/authorize";
import { ForbiddenError } from "../../server/auth/errors";
import { actorByEmail } from "../helpers/fixtures";

// The seed data only has one organization, so this test creates a throwaway second
// organization + admin (cleaned up in afterAll) purely to prove org-to-org isolation —
// it never touches the seeded Forum Group org or its admin.
describe("admin organization isolation", () => {
  const tempOrgIds: string[] = [];
  const tempProfileIds: string[] = [];

  afterAll(async () => {
    for (const id of tempOrgIds) {
      await db.delete(organizationMemberships).where(eq(organizationMemberships.organizationId, id));
      await db.delete(organizations).where(eq(organizations.id, id));
    }
    for (const id of tempProfileIds) {
      await db.delete(profiles).where(eq(profiles.id, id));
    }
  });

  it("an admin of org A cannot administer org B", async () => {
    const [orgB] = await db
      .insert(organizations)
      .values({ name: "Other Org (test-only)" })
      .returning();
    tempOrgIds.push(orgB.id);

    const [otherAdminProfile] = await db
      .insert(profiles)
      .values({ fullName: "Other Admin", email: "other.admin@example.test" })
      .returning();
    tempProfileIds.push(otherAdminProfile.id);

    await db
      .insert(organizationMemberships)
      .values({ organizationId: orgB.id, profileId: otherAdminProfile.id, role: "admin" });

    const forumGroupAdmin = await actorByEmail("admin@example.test");
    await expect(requireAdminOrg(forumGroupAdmin, orgB.id)).rejects.toThrow(ForbiddenError);

    const otherAdminActor = {
      profileId: otherAdminProfile.id,
      fullName: "Other Admin",
      email: "other.admin@example.test",
      phone: null,
      mustChangePassword: false,
      company: null,
      termsAcceptedAt: null,
    };
    const result = await requireAdminOrg(otherAdminActor, orgB.id);
    expect(result.organizationId).toBe(orgB.id);
  });
});
