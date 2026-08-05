import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "../../server/db/client";
import { profiles, groupMemberships } from "../../server/db/schema";
import { createSession, destroySession } from "../../server/auth/session";
import { SESSION_COOKIE_NAME } from "../../server/auth/cookies";
import { actorByEmail } from "../helpers/fixtures";

// Same real-session-cookie mocking approach as tests/integration/submit-and-retry.test.ts.
let mockToken: string | undefined;
vi.mock("next/headers", () => ({
  cookies: () => ({
    get: (name: string) => (name === SESSION_COOKIE_NAME && mockToken ? { value: mockToken } : undefined),
    set: () => {},
    delete: () => {},
  }),
}));

const { updateOwnProfileAction, adminUpdateParticipantAction } = await import("../../server/account/actions");

describe("onboarding — full name, company, terms acceptance (server/account/actions.ts)", () => {
  let aliceToken: string;
  let bobToken: string;
  let facilitatorAToken: string;
  let originalAlice: { fullName: string; company: string | null; termsAcceptedAt: Date | null };

  beforeAll(async () => {
    const alice = await actorByEmail("alice@example.test");
    const bob = await actorByEmail("bob@example.test");
    const facA = await actorByEmail("facilitator.a@example.test");
    aliceToken = await createSession(alice.profileId);
    bobToken = await createSession(bob.profileId);
    facilitatorAToken = await createSession(facA.profileId);

    const [row] = await db
      .select({ fullName: profiles.fullName, company: profiles.company, termsAcceptedAt: profiles.termsAcceptedAt })
      .from(profiles)
      .where(eq(profiles.email, "alice@example.test"))
      .limit(1);
    originalAlice = row;
  });

  afterAll(async () => {
    // Restore Alice exactly — this suite is the only one that ever sets her company/terms.
    await db
      .update(profiles)
      .set({ fullName: originalAlice.fullName, company: originalAlice.company, termsAcceptedAt: originalAlice.termsAcceptedAt })
      .where(eq(profiles.email, "alice@example.test"));
    await destroySession(aliceToken);
    await destroySession(bobToken);
    await destroySession(facilitatorAToken);
  });

  it("seeded synthetic accounts start with onboarding outstanding (never silently pre-accepted)", async () => {
    expect(originalAlice.termsAcceptedAt).toBeNull();
  });

  it("refuses to complete onboarding without checking the terms box", async () => {
    mockToken = aliceToken;
    const result = await updateOwnProfileAction("Alice Testovna", "Test Co", false);
    expect(result).toEqual({ ok: false, error: "terms_required" });

    const [row] = await db.select({ termsAcceptedAt: profiles.termsAcceptedAt }).from(profiles).where(eq(profiles.email, "alice@example.test")).limit(1);
    expect(row.termsAcceptedAt).toBeNull();
  });

  it("refuses an empty name or empty company", async () => {
    mockToken = aliceToken;
    expect(await updateOwnProfileAction("", "Test Co", true)).toEqual({ ok: false, error: "invalid_name" });
    expect(await updateOwnProfileAction("Alice Testovna", "  ", true)).toEqual({ ok: false, error: "invalid_company" });
  });

  it("completes onboarding, stamping terms_accepted_at exactly once", async () => {
    mockToken = aliceToken;
    const result = await updateOwnProfileAction("Alice Testovna", "Test Co", true);
    expect(result).toEqual({ ok: true });

    const [row] = await db
      .select({ fullName: profiles.fullName, company: profiles.company, termsAcceptedAt: profiles.termsAcceptedAt })
      .from(profiles)
      .where(eq(profiles.email, "alice@example.test"))
      .limit(1);
    expect(row.fullName).toBe("Alice Testovna");
    expect(row.company).toBe("Test Co");
    expect(row.termsAcceptedAt).toBeInstanceOf(Date);
    const firstAcceptedAt = row.termsAcceptedAt!.getTime();

    // A later self-edit (from /account) does not require re-checking the box, and never
    // backdates/clears the original acceptance timestamp.
    const second = await updateOwnProfileAction("Alice T.", "New Co", false);
    expect(second).toEqual({ ok: true });
    const [row2] = await db
      .select({ fullName: profiles.fullName, company: profiles.company, termsAcceptedAt: profiles.termsAcceptedAt })
      .from(profiles)
      .where(eq(profiles.email, "alice@example.test"))
      .limit(1);
    expect(row2.fullName).toBe("Alice T.");
    expect(row2.company).toBe("New Co");
    expect(row2.termsAcceptedAt!.getTime()).toBe(firstAcceptedAt);
  });

  it("a self-edit only ever touches the caller's own profile, never one supplied by id", async () => {
    // updateOwnProfileAction takes no profile/membership id at all — Bob calling it can only
    // ever change Bob's own row. Prove Alice's row (touched by the previous test) is untouched.
    mockToken = bobToken;
    const before = await db.select({ fullName: profiles.fullName }).from(profiles).where(eq(profiles.email, "bob@example.test")).limit(1);
    const result = await updateOwnProfileAction("Bob Testovich", "Bob Co", true);
    expect(result).toEqual({ ok: true });

    const [aliceRow] = await db.select({ fullName: profiles.fullName }).from(profiles).where(eq(profiles.email, "alice@example.test")).limit(1);
    expect(aliceRow.fullName).toBe("Alice T."); // unaffected by Bob's call
    void before;

    // cleanup Bob back to seed defaults for other test files
    await db.update(profiles).set({ fullName: "Bob", company: null, termsAcceptedAt: null }).where(eq(profiles.email, "bob@example.test"));
  });
});

describe("admin editing a participant's name/company (server/account/actions.ts)", () => {
  let adminToken: string;
  let facilitatorAToken: string;

  beforeAll(async () => {
    const admin = await actorByEmail("admin@example.test");
    const facA = await actorByEmail("facilitator.a@example.test");
    adminToken = await createSession(admin.profileId);
    facilitatorAToken = await createSession(facA.profileId);
  });

  afterAll(async () => {
    await destroySession(adminToken);
    await destroySession(facilitatorAToken);
    await db.update(profiles).set({ fullName: "Alice", company: null }).where(eq(profiles.email, "alice@example.test"));
  });

  it("the org admin can edit a participant's name/company in their own organization", async () => {
    const [membership] = await db
      .select({ id: groupMemberships.id })
      .from(groupMemberships)
      .innerJoin(profiles, eq(groupMemberships.profileId, profiles.id))
      .where(eq(profiles.email, "alice@example.test"))
      .limit(1);

    mockToken = adminToken;
    const result = await adminUpdateParticipantAction(membership.id, "Alice Admin-Edited", "Admin Co");
    expect(result).toEqual({ ok: true });

    const [row] = await db.select({ fullName: profiles.fullName, company: profiles.company }).from(profiles).where(eq(profiles.email, "alice@example.test")).limit(1);
    expect(row.fullName).toBe("Alice Admin-Edited");
    expect(row.company).toBe("Admin Co");
  });

  it("a facilitator (not an org admin) cannot use the admin edit action, even for their own group", async () => {
    const [membership] = await db
      .select({ id: groupMemberships.id })
      .from(groupMemberships)
      .innerJoin(profiles, eq(groupMemberships.profileId, profiles.id))
      .where(eq(profiles.email, "alice@example.test"))
      .limit(1);

    mockToken = facilitatorAToken;
    const before = await db.select({ fullName: profiles.fullName }).from(profiles).where(eq(profiles.email, "alice@example.test")).limit(1);
    const result = await adminUpdateParticipantAction(membership.id, "Should Not Apply", "Nope");
    expect(result).toEqual({ ok: false, error: "forbidden" });

    const after = await db.select({ fullName: profiles.fullName }).from(profiles).where(eq(profiles.email, "alice@example.test")).limit(1);
    expect(after[0].fullName).toBe(before[0].fullName);
  });
});
