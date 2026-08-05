"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "../db/client";
import {
  paymentRecords,
  cycleEnrollments,
  cycles,
  groupMemberships,
  profiles,
  formAssignments,
  formAssignmentOverrides,
  auditEvents,
} from "../db/schema";
import { requireAuthenticated } from "../auth/current-actor";
import { requireManagedGroup } from "./queries";
import { ForbiddenError, UnauthenticatedError } from "../auth/errors";
import { generateInitialPassword, hashPassword } from "../auth/password";

type ActionResult = { ok: true } | { ok: false; error: string };

async function logAudit(organizationId: string, actorProfileId: string, action: string, entityType: string, entityId: string) {
  await db.insert(auditEvents).values({ organizationId, actorProfileId, action, entityType, entityId });
}

export async function setPaymentStatusAction(paymentId: string, status: string): Promise<ActionResult> {
  let actor;
  try {
    actor = await requireAuthenticated();
  } catch {
    return { ok: false, error: "forbidden" };
  }

  try {
    const [payment] = await db
      .select({ id: paymentRecords.id, enrollmentId: paymentRecords.enrollmentId })
      .from(paymentRecords)
      .where(eq(paymentRecords.id, paymentId))
      .limit(1);
    if (!payment) return { ok: false, error: "not_found" };

    const [enrollment] = await db
      .select({ groupId: cycles.groupId })
      .from(cycleEnrollments)
      .innerJoin(cycles, eq(cycleEnrollments.cycleId, cycles.id))
      .where(eq(cycleEnrollments.id, payment.enrollmentId))
      .limit(1);
    if (!enrollment) return { ok: false, error: "not_found" };

    const group = await requireManagedGroup(actor, enrollment.groupId);

    const paidOn = status === "paid" ? new Date().toISOString().slice(0, 10) : null;
    await db
      .update(paymentRecords)
      .set({ status, paidOn, updatedAt: new Date() })
      .where(eq(paymentRecords.id, paymentId));

    await logAudit(group.organizationId, actor.profileId, "set_payment_status", "payment_record", paymentId);
    return { ok: true };
  } catch (err) {
    if (err instanceof ForbiddenError || err instanceof UnauthenticatedError) return { ok: false, error: "forbidden" };
    console.error("[admin] setPaymentStatusAction:", err instanceof Error ? err.message : "unknown error");
    return { ok: false, error: "server_error" };
  }
}

async function setProfileAccessStatus(membershipId: string, newStatus: "active" | "deactivated"): Promise<ActionResult> {
  let actor;
  try {
    actor = await requireAuthenticated();
  } catch {
    return { ok: false, error: "forbidden" };
  }

  try {
    const [membership] = await db
      .select({ groupId: groupMemberships.groupId, profileId: groupMemberships.profileId })
      .from(groupMemberships)
      .where(eq(groupMemberships.id, membershipId))
      .limit(1);
    if (!membership) return { ok: false, error: "not_found" };

    const group = await requireManagedGroup(actor, membership.groupId);

    // Deactivation revokes access without deleting any history (AUTH-02) — the profile row,
    // its submissions, goals, and commitments are all untouched; only future session lookups
    // will start failing the live access_status check in server/auth/session.ts.
    await db.update(profiles).set({ accessStatus: newStatus }).where(eq(profiles.id, membership.profileId));

    await logAudit(
      group.organizationId,
      actor.profileId,
      newStatus === "deactivated" ? "deactivate_profile" : "reactivate_profile",
      "profile",
      membership.profileId
    );
    return { ok: true };
  } catch (err) {
    if (err instanceof ForbiddenError || err instanceof UnauthenticatedError) return { ok: false, error: "forbidden" };
    console.error("[admin] setProfileAccessStatus:", err instanceof Error ? err.message : "unknown error");
    return { ok: false, error: "server_error" };
  }
}

export async function deactivateProfileAction(membershipId: string): Promise<ActionResult> {
  return setProfileAccessStatus(membershipId, "deactivated");
}

export async function reactivateProfileAction(membershipId: string): Promise<ActionResult> {
  return setProfileAccessStatus(membershipId, "active");
}

export type IssuePasswordResult = { ok: true; password: string } | { ok: false; error: string };

/**
 * Generates a new initial password for a participant, hashed and stored, and returns the
 * plaintext exactly once so the admin can relay it manually (WhatsApp, in person, etc.) —
 * never logged, never stored anywhere in plaintext. Forces a change on the participant's
 * next login.
 */
export async function resetParticipantPasswordAction(membershipId: string): Promise<IssuePasswordResult> {
  let actor;
  try {
    actor = await requireAuthenticated();
  } catch {
    return { ok: false, error: "forbidden" };
  }

  try {
    const [membership] = await db
      .select({ groupId: groupMemberships.groupId, profileId: groupMemberships.profileId })
      .from(groupMemberships)
      .where(eq(groupMemberships.id, membershipId))
      .limit(1);
    if (!membership) return { ok: false, error: "not_found" };

    const group = await requireManagedGroup(actor, membership.groupId);

    const password = generateInitialPassword();
    const passwordHash = await hashPassword(password);
    await db
      .update(profiles)
      .set({ passwordHash, mustChangePassword: true })
      .where(eq(profiles.id, membership.profileId));

    await logAudit(group.organizationId, actor.profileId, "issue_password", "profile", membership.profileId);
    return { ok: true, password };
  } catch (err) {
    if (err instanceof ForbiddenError || err instanceof UnauthenticatedError) return { ok: false, error: "forbidden" };
    console.error("[admin] resetParticipantPasswordAction:", err instanceof Error ? err.message : "unknown error");
    return { ok: false, error: "server_error" };
  }
}

// Thin Promise<void>-returning wrappers for direct use as <form action={...}> — the testable
// logic above returns a typed result so integration tests can assert on it; forms here have
// no client-side error UI to feed a result into, so this is a deliberate, minimal P0 tradeoff.
// Each revalidates /admin/groups/[groupId] so the page reflects the change immediately instead
// of only on the next full navigation.
export async function setPaymentStatusFormAction(paymentId: string, status: string, groupId: string): Promise<void> {
  await setPaymentStatusAction(paymentId, status);
  revalidatePath(`/admin/groups/${groupId}`);
}
export async function deactivateProfileFormAction(membershipId: string, groupId: string): Promise<void> {
  await deactivateProfileAction(membershipId);
  revalidatePath(`/admin/groups/${groupId}`);
}
export async function reactivateProfileFormAction(membershipId: string, groupId: string): Promise<void> {
  await reactivateProfileAction(membershipId);
  revalidatePath(`/admin/groups/${groupId}`);
}
export async function setAssignmentAvailabilityFormAction(
  assignmentId: string,
  action: "open" | "close",
  groupId: string
): Promise<void> {
  await setAssignmentAvailabilityAction(assignmentId, action);
  revalidatePath(`/admin/groups/${groupId}`);
}

export async function setAssignmentAvailabilityAction(
  assignmentId: string,
  action: "open" | "close"
): Promise<ActionResult> {
  let actor;
  try {
    actor = await requireAuthenticated();
  } catch {
    return { ok: false, error: "forbidden" };
  }

  try {
    const [assignment] = await db
      .select({ id: formAssignments.id, cycleId: formAssignments.cycleId })
      .from(formAssignments)
      .where(eq(formAssignments.id, assignmentId))
      .limit(1);
    if (!assignment) return { ok: false, error: "not_found" };

    const [cycle] = await db.select({ groupId: cycles.groupId }).from(cycles).where(eq(cycles.id, assignment.cycleId)).limit(1);
    if (!cycle) return { ok: false, error: "not_found" };

    const group = await requireManagedGroup(actor, cycle.groupId);

    const now = new Date();
    if (action === "open") {
      await db.update(formAssignments).set({ openAt: now }).where(eq(formAssignments.id, assignmentId));
    } else {
      await db.update(formAssignments).set({ closeAt: now }).where(eq(formAssignments.id, assignmentId));
    }

    await logAudit(
      group.organizationId,
      actor.profileId,
      action === "open" ? "open_assignment" : "close_assignment",
      "form_assignment",
      assignmentId
    );
    return { ok: true };
  } catch (err) {
    if (err instanceof ForbiddenError || err instanceof UnauthenticatedError) return { ok: false, error: "forbidden" };
    console.error("[admin] setAssignmentAvailabilityAction:", err instanceof Error ? err.message : "unknown error");
    return { ok: false, error: "server_error" };
  }
}

/**
 * Forces one participant's copy of an assignment open or closed independent of the cycle-wide
 * dates ("open" | "close"), or removes the override entirely so it falls back to those dates
 * ("clear") — the mechanism that lets participants move through the 12 weeks at their own pace
 * instead of in lockstep with the rest of their group.
 */
export async function setAssignmentOverrideAction(
  enrollmentId: string,
  assignmentId: string,
  mode: "open" | "close" | "clear"
): Promise<ActionResult> {
  let actor;
  try {
    actor = await requireAuthenticated();
  } catch {
    return { ok: false, error: "forbidden" };
  }

  try {
    const [assignment] = await db
      .select({ id: formAssignments.id, cycleId: formAssignments.cycleId })
      .from(formAssignments)
      .where(eq(formAssignments.id, assignmentId))
      .limit(1);
    if (!assignment) return { ok: false, error: "not_found" };

    const [cycle] = await db.select({ groupId: cycles.groupId }).from(cycles).where(eq(cycles.id, assignment.cycleId)).limit(1);
    if (!cycle) return { ok: false, error: "not_found" };

    const group = await requireManagedGroup(actor, cycle.groupId);

    // The enrollment must actually belong to this same cycle — never let a client-supplied id
    // pair mismatch across cycles/groups.
    const [enrollment] = await db
      .select({ id: cycleEnrollments.id })
      .from(cycleEnrollments)
      .where(and(eq(cycleEnrollments.id, enrollmentId), eq(cycleEnrollments.cycleId, assignment.cycleId)))
      .limit(1);
    if (!enrollment) return { ok: false, error: "not_found" };

    if (mode === "clear") {
      await db
        .delete(formAssignmentOverrides)
        .where(and(eq(formAssignmentOverrides.assignmentId, assignmentId), eq(formAssignmentOverrides.enrollmentId, enrollmentId)));
    } else {
      await db
        .insert(formAssignmentOverrides)
        .values({
          assignmentId,
          enrollmentId,
          forceAvailable: mode === "open",
          actorProfileId: actor.profileId,
        })
        .onConflictDoUpdate({
          target: [formAssignmentOverrides.assignmentId, formAssignmentOverrides.enrollmentId],
          set: { forceAvailable: mode === "open", actorProfileId: actor.profileId, createdAt: new Date() },
        });
    }

    await logAudit(
      group.organizationId,
      actor.profileId,
      `${mode}_assignment_override`,
      "form_assignment_override",
      assignmentId
    );
    return { ok: true };
  } catch (err) {
    if (err instanceof ForbiddenError || err instanceof UnauthenticatedError) return { ok: false, error: "forbidden" };
    console.error("[admin] setAssignmentOverrideAction:", err instanceof Error ? err.message : "unknown error");
    return { ok: false, error: "server_error" };
  }
}

export async function setAssignmentOverrideFormAction(
  enrollmentId: string,
  groupId: string,
  formData: FormData
): Promise<void> {
  const assignmentId = String(formData.get("assignmentId") ?? "");
  const mode = String(formData.get("mode") ?? "");
  if (assignmentId && (mode === "open" || mode === "close" || mode === "clear")) {
    await setAssignmentOverrideAction(enrollmentId, assignmentId, mode);
  }
  revalidatePath(`/admin/groups/${groupId}`);
}
