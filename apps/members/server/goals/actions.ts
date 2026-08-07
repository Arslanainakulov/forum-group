"use server";

// Participant-facing goal-change actions — the feature request behind this file: "allow
// participants to change their goal if needed". Two tiers, matching the exact distinction
// weekly.ts's own "Нужно ли изменить главную цель цикла?" question already draws
// ("уточнить формулировку без смены смысла" vs "существенно изменить цель") — that question
// could only flag a change before this, never make one.
//
//  - Minor (reword): direct edit of goals.text/targetDate/successCriteria. Self-service, no
//    facilitator/admin action needed, but requires a one-line reason so the change isn't silent.
//  - Major (substantive): NOT self-service. /cycle/forms/[assignmentId]/page.tsx already tells a
//    participant "Изменить её может только администратор, переоткрыв форму" for any submitted
//    form — that copy predates this feature and states the intended design, so a major goal
//    change goes through the same door: the participant requests it here (a pure signal, no data
//    mutation), an admin grants it from /admin/groups/[groupId] (reopenGoalsSubmissionAction,
//    admin/actions.ts), which flips the submission to the schema's already-defined but
//    previously-never-set "reopened" status — then the participant redoes the existing 30-
//    question "Цель на цикл" form through the existing, unmodified quiz flow.
//
// Both tiers log to audit_events (existing table, already used by admin/actions.ts for the
// equivalent admin-side actions) so there's one activity trail, not a bespoke notification system.

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "../db/client";
import { goals, auditEvents, cycleEnrollments, cycles, groups } from "../db/schema";
import { requireAuthenticated } from "../auth/current-actor";
import { requireParticipantEnrollment } from "../auth/authorize";
import { ForbiddenError, UnauthenticatedError } from "../auth/errors";

type ActionResult = { ok: true } | { ok: false; error: string };

async function organizationIdForEnrollment(enrollmentId: string): Promise<string | null> {
  const [row] = await db
    .select({ organizationId: groups.organizationId })
    .from(cycleEnrollments)
    .innerJoin(cycles, eq(cycleEnrollments.cycleId, cycles.id))
    .innerJoin(groups, eq(cycles.groupId, groups.id))
    .where(eq(cycleEnrollments.id, enrollmentId))
    .limit(1);
  return row?.organizationId ?? null;
}

async function logGoalEvent(organizationId: string, actorProfileId: string, action: string, goalId: string, reason: string | null) {
  await db.insert(auditEvents).values({ organizationId, actorProfileId, action, entityType: "goal", entityId: goalId, reason });
}

export async function updateGoalMinorAction(
  enrollmentId: string,
  text: string,
  targetDate: string,
  successCriteria: string,
  reason: string
): Promise<ActionResult> {
  let actor;
  try {
    actor = await requireAuthenticated();
  } catch {
    return { ok: false, error: "forbidden" };
  }

  const trimmedText = text.trim();
  const trimmedReason = reason.trim();
  if (!trimmedText) return { ok: false, error: "invalid_text" };
  if (!trimmedReason) return { ok: false, error: "reason_required" };

  try {
    await requireParticipantEnrollment(actor, enrollmentId);

    const [existingGoal] = await db
      .select({ id: goals.id })
      .from(goals)
      .where(and(eq(goals.enrollmentId, enrollmentId), eq(goals.kind, "primary")))
      .limit(1);
    if (!existingGoal) return { ok: false, error: "not_found" };

    await db
      .update(goals)
      .set({
        text: trimmedText,
        targetDate: targetDate || null,
        successCriteria: successCriteria.trim() || null,
        updatedAt: new Date(),
      })
      .where(eq(goals.id, existingGoal.id));

    const organizationId = await organizationIdForEnrollment(enrollmentId);
    if (organizationId) await logGoalEvent(organizationId, actor.profileId, "goal_reworded", existingGoal.id, trimmedReason);

    revalidatePath("/cycle");
    return { ok: true };
  } catch (err) {
    if (err instanceof ForbiddenError || err instanceof UnauthenticatedError) return { ok: false, error: "forbidden" };
    console.error("[goals] updateGoalMinorAction:", err instanceof Error ? err.message : "unknown error");
    return { ok: false, error: "server_error" };
  }
}

/** Pure signal — no data changes. An admin sees this on the group page and decides whether to
 * grant it (reopenGoalsSubmissionAction). Kept a signal rather than an auto-approval because the
 * weekly report's own existing "существенно изменить цель" question already treats a substantive
 * change as something a facilitator should be aware of before it happens, not after. */
export async function requestGoalReviewAction(enrollmentId: string): Promise<ActionResult> {
  let actor;
  try {
    actor = await requireAuthenticated();
  } catch {
    return { ok: false, error: "forbidden" };
  }

  try {
    await requireParticipantEnrollment(actor, enrollmentId);

    const [existingGoal] = await db
      .select({ id: goals.id })
      .from(goals)
      .where(and(eq(goals.enrollmentId, enrollmentId), eq(goals.kind, "primary")))
      .limit(1);
    if (!existingGoal) return { ok: false, error: "not_found" };

    const organizationId = await organizationIdForEnrollment(enrollmentId);
    if (!organizationId) return { ok: false, error: "not_found" };

    await logGoalEvent(organizationId, actor.profileId, "goal_reopen_requested", existingGoal.id, null);
    revalidatePath("/cycle");
    return { ok: true };
  } catch (err) {
    if (err instanceof ForbiddenError || err instanceof UnauthenticatedError) return { ok: false, error: "forbidden" };
    console.error("[goals] requestGoalReviewAction:", err instanceof Error ? err.message : "unknown error");
    return { ok: false, error: "server_error" };
  }
}
