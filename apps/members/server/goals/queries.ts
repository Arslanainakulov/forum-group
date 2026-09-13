// Read side of the goal-change feature (server/goals/actions.ts has the mutations). Split out
// rather than left inside actions.ts because that file is "use server" — every export there
// becomes a callable Server Action, which is unnecessary overhead for plain reads and doesn't
// match this codebase's own queries.ts/actions.ts split used everywhere else (server/admin,
// server/facilitator, server/forms).

import { and, eq, inArray, desc } from "drizzle-orm";
import { db } from "../db/client";
import { goals, auditEvents, cycleEnrollments, formSubmissions, formAssignments, formVersions, formTemplates } from "../db/schema";

/** The goals-type submission's current status for one enrollment, if the assignment/submission
 * exist yet — lets /cycle decide whether to show "edit"/"request review" (normal) or "you're
 * mid-rewrite, finish the form" (status === "reopened"). */
export async function getGoalsSubmissionStatus(enrollmentId: string): Promise<{ assignmentId: string; status: string } | null> {
  const [enrollment] = await db
    .select({ cycleId: cycleEnrollments.cycleId })
    .from(cycleEnrollments)
    .where(eq(cycleEnrollments.id, enrollmentId))
    .limit(1);
  if (!enrollment) return null;

  const [row] = await db
    .select({ assignmentId: formAssignments.id, status: formSubmissions.status })
    .from(formAssignments)
    .innerJoin(formVersions, eq(formAssignments.versionId, formVersions.id))
    .innerJoin(formTemplates, eq(formVersions.templateId, formTemplates.id))
    .leftJoin(
      formSubmissions,
      and(eq(formSubmissions.assignmentId, formAssignments.id), eq(formSubmissions.enrollmentId, enrollmentId))
    )
    .where(and(eq(formAssignments.cycleId, enrollment.cycleId), eq(formTemplates.type, "goals")))
    .limit(1);
  return row ? { assignmentId: row.assignmentId, status: row.status ?? "draft" } : null;
}

/** True if the most recent goal_reopen_requested for this goal has no later goal_reopen_granted
 * — i.e. the participant asked and nobody has actioned it yet. Derived from audit_events instead
 * of a new status column: both events already need to exist for the activity trail, and "is it
 * pending" is exactly "which of the two happened most recently". Single-goal version, used on
 * /cycle where there's only ever one participant's own goal in view. */
export async function isGoalReviewPending(goalId: string): Promise<boolean> {
  const [latest] = await db
    .select({ action: auditEvents.action })
    .from(auditEvents)
    .where(and(eq(auditEvents.entityType, "goal"), eq(auditEvents.entityId, goalId)))
    .orderBy(desc(auditEvents.occurredAt))
    .limit(1);
  return latest?.action === "goal_reopen_requested";
}

/** Batched version for the admin group page: which enrollments (out of a whole roster) have a
 * primary goal with a pending review request. One query for goal ids, one for their audit
 * events, reduced to "latest event per goal" in memory — same batching shape as every other
 * admin query in this codebase (see server/admin/queries.ts), not one isGoalReviewPending call
 * per roster row. */
export async function getPendingGoalReviewsForEnrollments(enrollmentIds: string[]): Promise<Set<string>> {
  if (enrollmentIds.length === 0) return new Set();

  const goalRows = await db
    .select({ id: goals.id, enrollmentId: goals.enrollmentId })
    .from(goals)
    .where(and(inArray(goals.enrollmentId, enrollmentIds), eq(goals.kind, "primary")));
  if (goalRows.length === 0) return new Set();

  const enrollmentByGoalId = new Map(goalRows.map((g) => [g.id, g.enrollmentId]));
  const events = await db
    .select({ entityId: auditEvents.entityId, action: auditEvents.action, occurredAt: auditEvents.occurredAt })
    .from(auditEvents)
    .where(and(eq(auditEvents.entityType, "goal"), inArray(auditEvents.entityId, [...enrollmentByGoalId.keys()])))
    .orderBy(desc(auditEvents.occurredAt));

  const latestActionByGoalId = new Map<string, string>();
  for (const e of events) {
    if (!e.entityId || latestActionByGoalId.has(e.entityId)) continue; // already-seen = later event, since sorted desc
    latestActionByGoalId.set(e.entityId, e.action);
  }

  const pending = new Set<string>();
  for (const [goalId, action] of latestActionByGoalId) {
    if (action === "goal_reopen_requested") {
      const enrollmentId = enrollmentByGoalId.get(goalId);
      if (enrollmentId) pending.add(enrollmentId);
    }
  }
  return pending;
}
