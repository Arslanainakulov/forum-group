import { randomBytes, createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { sessions, profiles } from "../db/schema";

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Creates a session row and returns the raw token — the raw value is never stored, only its hash. */
export async function createSession(profileId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  await db.insert(sessions).values({
    tokenHash: hashToken(token),
    profileId,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
  });
  return token;
}

export async function destroySession(token: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
}

export type Actor = {
  profileId: string;
  fullName: string;
  email: string;
  phone: string | null;
  mustChangePassword: boolean;
  company: string | null;
  termsAcceptedAt: Date | null;
};

/**
 * Resolves a raw session token to the current actor, re-checking the profile's
 * access_status live on every call (not cached at session-creation time) so a
 * deactivation takes effect immediately, per AUTH-02.
 */
export async function getActorByToken(token: string | undefined | null): Promise<Actor | null> {
  if (!token) return null;

  const rows = await db
    .select({
      profileId: profiles.id,
      fullName: profiles.fullName,
      email: profiles.email,
      phone: profiles.phone,
      mustChangePassword: profiles.mustChangePassword,
      accessStatus: profiles.accessStatus,
      company: profiles.company,
      termsAcceptedAt: profiles.termsAcceptedAt,
      expiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .innerJoin(profiles, eq(sessions.profileId, profiles.id))
    .where(eq(sessions.tokenHash, hashToken(token)))
    .limit(1);

  const row = rows[0];
  if (!row) return null;
  if (row.accessStatus !== "active") return null;
  if (row.expiresAt.getTime() < Date.now()) return null;

  return {
    profileId: row.profileId,
    fullName: row.fullName,
    email: row.email,
    phone: row.phone,
    mustChangePassword: row.mustChangePassword,
    company: row.company,
    termsAcceptedAt: row.termsAcceptedAt,
  };
}
