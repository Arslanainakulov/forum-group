"use server";

import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { profiles, groupMemberships } from "../db/schema";
import { requireAuthenticated } from "../auth/current-actor";
import { requireManagedGroup } from "../admin/queries";
import { ForbiddenError, UnauthenticatedError } from "../auth/errors";

export type UpdateProfileResult = { ok: true } | { ok: false; error: string };

/**
 * Onboarding (first use, before terms_accepted_at is set) AND every later self-edit share this
 * one action — onboarding just also stamps terms_accepted_at. A profile only ever edits its own
 * row (no id parameter is accepted from the client); see adminUpdateParticipantAction below for
 * the separate, group-scoped path an admin uses to edit someone else's.
 */
export async function updateOwnProfileAction(
  fullName: string,
  company: string,
  acceptTerms: boolean
): Promise<UpdateProfileResult> {
  let actor;
  try {
    actor = await requireAuthenticated();
  } catch {
    return { ok: false, error: "forbidden" };
  }

  const trimmedName = fullName.trim();
  const trimmedCompany = company.trim();
  if (!trimmedName) return { ok: false, error: "invalid_name" };
  if (!trimmedCompany) return { ok: false, error: "invalid_company" };

  // Onboarding (terms not yet accepted) requires checking the box in the same submit; a later
  // self-edit from /account, after terms are already accepted, does not re-require it.
  const alreadyAccepted = actor.termsAcceptedAt !== null;
  if (!alreadyAccepted && !acceptTerms) return { ok: false, error: "terms_required" };

  try {
    await db
      .update(profiles)
      .set({
        fullName: trimmedName,
        company: trimmedCompany,
        ...(alreadyAccepted ? {} : { termsAcceptedAt: new Date() }),
      })
      .where(eq(profiles.id, actor.profileId));
    return { ok: true };
  } catch (err) {
    console.error("[account] updateOwnProfileAction:", err instanceof Error ? err.message : "unknown error");
    return { ok: false, error: "server_error" };
  }
}

/** Admin editing a participant's name/company on their behalf ("...or admins if needed") —
 * group-scoped like every other admin roster action, never a bare profile id from the client
 * without re-deriving that the actor actually manages this membership's group. */
export async function adminUpdateParticipantAction(
  membershipId: string,
  fullName: string,
  company: string
): Promise<UpdateProfileResult> {
  let actor;
  try {
    actor = await requireAuthenticated();
  } catch {
    return { ok: false, error: "forbidden" };
  }

  const trimmedName = fullName.trim();
  const trimmedCompany = company.trim();
  if (!trimmedName) return { ok: false, error: "invalid_name" };

  try {
    const [membership] = await db
      .select({ groupId: groupMemberships.groupId, profileId: groupMemberships.profileId })
      .from(groupMemberships)
      .where(eq(groupMemberships.id, membershipId))
      .limit(1);
    if (!membership) return { ok: false, error: "not_found" };

    await requireManagedGroup(actor, membership.groupId);

    await db
      .update(profiles)
      .set({ fullName: trimmedName, company: trimmedCompany || null })
      .where(eq(profiles.id, membership.profileId));
    return { ok: true };
  } catch (err) {
    if (err instanceof ForbiddenError || err instanceof UnauthenticatedError) return { ok: false, error: "forbidden" };
    console.error("[account] adminUpdateParticipantAction:", err instanceof Error ? err.message : "unknown error");
    return { ok: false, error: "server_error" };
  }
}
