import { describe, it, expect, afterEach } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "../../server/db/client";
import { profiles, sessions } from "../../server/db/schema";
import { createSession, destroySession, getActorByToken } from "../../server/auth/session";
import { actorByEmail } from "../helpers/fixtures";

// AUTH-02: deactivation must take effect immediately, even for a session created while active.
describe("deactivated account loses access immediately (AUTH-02)", () => {
  let token: string | null = null;

  afterEach(async () => {
    await db.update(profiles).set({ accessStatus: "active" }).where(eq(profiles.email, "bob@example.test"));
    if (token) {
      await destroySession(token);
      token = null;
    }
  });

  it("an existing session stops working the moment the profile is deactivated", async () => {
    const bob = await actorByEmail("bob@example.test");
    token = await createSession(bob.profileId);

    const beforeDeactivation = await getActorByToken(token);
    expect(beforeDeactivation?.email).toBe("bob@example.test");

    await db.update(profiles).set({ accessStatus: "deactivated" }).where(eq(profiles.id, bob.profileId));

    const afterDeactivation = await getActorByToken(token);
    expect(afterDeactivation).toBeNull();

    // The session row itself is untouched — access is denied by the live status check,
    // not by session deletion. Confirms the check is live, not cached at login time.
    const stillExists = await db.select().from(sessions).where(eq(sessions.profileId, bob.profileId));
    expect(stillExists.length).toBeGreaterThan(0);
  });

  it("a bogus/unknown token never resolves to an actor", async () => {
    const result = await getActorByToken("not-a-real-token");
    expect(result).toBeNull();
  });

  it("null/undefined token resolves to no actor", async () => {
    expect(await getActorByToken(undefined)).toBeNull();
    expect(await getActorByToken(null)).toBeNull();
  });
});
