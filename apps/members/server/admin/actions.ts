"use server";

import { revalidatePath } from "next/cache";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "../db/client";
import {
  paymentRecords,
  cycleEnrollments,
  cycles,
  groupMemberships,
  groups,
  meetings,
  profiles,
  formAssignments,
  formAssignmentOverrides,
  formSubmissions,
  formTemplates,
  formVersions,
  formQuestions,
  formAnswers,
  goals,
  auditEvents,
} from "../db/schema";
import { requireAuthenticated } from "../auth/current-actor";
import { requireManagedGroup } from "./queries";
import { getActorRoles, requireAdminOrg } from "../auth/authorize";
import { ForbiddenError, UnauthenticatedError } from "../auth/errors";
import { generateInitialPassword, hashPassword } from "../auth/password";
import { normalizePhone } from "../auth/phone";
import type { Actor } from "../auth/session";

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
      // Confirmed live bug (2026-08-06): clearing closeAt here is not optional. If this
      // assignment was ever closed before (closeAt set to a past timestamp) and is now being
      // reopened, leaving that stale closeAt in place makes openAt >= closeAt permanently — an
      // inverted window that keeps the assignment stuck "overdue" no matter how many more times
      // "Открыть" is clicked, since classifyAssignmentStatus checks closeAt independently of
      // openAt. Reopening must mean genuinely open, not "open until whenever it was last closed".
      await db.update(formAssignments).set({ openAt: now, closeAt: null }).where(eq(formAssignments.id, assignmentId));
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

/**
 * Reopens a participant's already-submitted "Цель на цикл" form for editing — the admin side of
 * the goal-change feature (server/goals/actions.ts has the participant side: a self-service
 * minor reword, or a request for this). Flips formSubmissions.status to 'reopened', a value the
 * schema already defined (see its comment) but nothing ever set until now; classifyAssignmentStatus
 * already treats it like 'draft' (fillable), and submitFormAction's existing goals-projection
 * upsert already handles a resubmission correctly — no changes needed to either. Deliberately
 * admin-only, not participant-self-service: /cycle/forms/[assignmentId]/page.tsx already tells a
 * participant "изменить её может только администратор, переоткрыв форму" for any submitted form,
 * so a goal reopen goes through the same door as everything else that copy describes.
 */
export async function reopenGoalsSubmissionAction(enrollmentId: string, groupId: string): Promise<ActionResult> {
  let actor;
  try {
    actor = await requireAuthenticated();
  } catch {
    return { ok: false, error: "forbidden" };
  }

  try {
    const [enrollment] = await db
      .select({ id: cycleEnrollments.id, cycleId: cycleEnrollments.cycleId })
      .from(cycleEnrollments)
      .where(eq(cycleEnrollments.id, enrollmentId))
      .limit(1);
    if (!enrollment) return { ok: false, error: "not_found" };

    const [cycle] = await db.select({ groupId: cycles.groupId }).from(cycles).where(eq(cycles.id, enrollment.cycleId)).limit(1);
    if (!cycle) return { ok: false, error: "not_found" };
    const group = await requireManagedGroup(actor, cycle.groupId);

    const [row] = await db
      .select({ submissionId: formSubmissions.id, status: formSubmissions.status, goalId: goals.id })
      .from(formAssignments)
      .innerJoin(formVersions, eq(formAssignments.versionId, formVersions.id))
      .innerJoin(formTemplates, eq(formVersions.templateId, formTemplates.id))
      .innerJoin(
        formSubmissions,
        and(eq(formSubmissions.assignmentId, formAssignments.id), eq(formSubmissions.enrollmentId, enrollmentId))
      )
      .leftJoin(goals, and(eq(goals.enrollmentId, enrollmentId), eq(goals.kind, "primary")))
      .where(and(eq(formAssignments.cycleId, enrollment.cycleId), eq(formTemplates.type, "goals")))
      .limit(1);
    if (!row) return { ok: false, error: "not_found" };
    if (row.status !== "submitted") return { ok: false, error: "not_submitted" };

    await db.update(formSubmissions).set({ status: "reopened", updatedAt: new Date() }).where(eq(formSubmissions.id, row.submissionId));

    if (row.goalId) {
      await db.insert(auditEvents).values({
        organizationId: group.organizationId,
        actorProfileId: actor.profileId,
        action: "goal_reopen_granted",
        entityType: "goal",
        entityId: row.goalId,
        reason: null,
      });
    }

    revalidatePath(`/admin/groups/${groupId}`);
    return { ok: true };
  } catch (err) {
    if (err instanceof ForbiddenError || err instanceof UnauthenticatedError) return { ok: false, error: "forbidden" };
    console.error("[admin] reopenGoalsSubmissionAction:", err instanceof Error ? err.message : "unknown error");
    return { ok: false, error: "server_error" };
  }
}

export async function reopenGoalsSubmissionFormAction(enrollmentId: string, groupId: string): Promise<void> {
  await reopenGoalsSubmissionAction(enrollmentId, groupId);
}

/**
 * Direct admin edit of a participant's primary goal — unlike reopenGoalsSubmissionAction (which
 * only unlocks the original 30-question form for the participant to redo themselves), this
 * writes goals.text/targetDate/successCriteria straight away. For the common case an admin
 * actually wants — fix a typo, tighten a date, correct something on a call — making them route
 * the participant through the full goal-setting quiz again was real friction with no benefit.
 * Same audit trail as the participant-facing edits (server/goals/actions.ts) so /admin's
 * "запросил(а) пересмотр" banner clears itself here too: getPendingGoalReviewsForEnrollments only
 * looks at the *latest* audit event per goal, and this logs a different action, so a pending
 * request is implicitly resolved by an admin just fixing the goal directly — no separate
 * "clear this request" step needed.
 */
export async function updateGoalAsAdminAction(
  enrollmentId: string,
  text: string,
  targetDate: string,
  successCriteria: string
): Promise<ActionResult> {
  let actor;
  try {
    actor = await requireAuthenticated();
  } catch {
    return { ok: false, error: "forbidden" };
  }

  const trimmedText = text.trim();
  if (!trimmedText) return { ok: false, error: "invalid_text" };

  try {
    const [enrollment] = await db
      .select({ id: cycleEnrollments.id, cycleId: cycleEnrollments.cycleId })
      .from(cycleEnrollments)
      .where(eq(cycleEnrollments.id, enrollmentId))
      .limit(1);
    if (!enrollment) return { ok: false, error: "not_found" };

    const [cycle] = await db.select({ groupId: cycles.groupId }).from(cycles).where(eq(cycles.id, enrollment.cycleId)).limit(1);
    if (!cycle) return { ok: false, error: "not_found" };
    const group = await requireManagedGroup(actor, cycle.groupId);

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

    await logAudit(group.organizationId, actor.profileId, "goal_edited_by_admin", "goal", existingGoal.id);

    revalidatePath(`/admin/groups/${cycle.groupId}/participants/${enrollmentId}`);
    revalidatePath(`/admin/groups/${cycle.groupId}`);
    revalidatePath("/cycle");
    return { ok: true };
  } catch (err) {
    if (err instanceof ForbiddenError || err instanceof UnauthenticatedError) return { ok: false, error: "forbidden" };
    console.error("[admin] updateGoalAsAdminAction:", err instanceof Error ? err.message : "unknown error");
    return { ok: false, error: "server_error" };
  }
}

/** Resolve the selected organization against the actor's active admin memberships. */
async function resolveActorAdminOrg(actor: Actor, selectedOrganizationId?: string): Promise<{ organizationId: string }> {
  const roles = await getActorRoles(actor);
  const org = selectedOrganizationId
    ? roles.adminOrganizations.find((item) => item.organizationId === selectedOrganizationId)
    : roles.adminOrganizations[0];
  if (!org) throw new ForbiddenError("Not an admin of any organization");
  await requireAdminOrg(actor, org.organizationId);
  return org;
}

export type CreateGroupResult = { ok: true; groupId: string } | { ok: false; error: string };

/** Minimal admin self-service: create a new group in the actor's own organization. Does not
 * create a cycle — that's a separate, deliberate action (createCycleAction) because it commits
 * to a real meeting schedule. */
export async function createGroupAction(number: number, name: string, organizationId?: string): Promise<CreateGroupResult> {
  let actor;
  try {
    actor = await requireAuthenticated();
  } catch {
    return { ok: false, error: "forbidden" };
  }

  if (!Number.isSafeInteger(number) || number <= 0) return { ok: false, error: "invalid_number" };
  const trimmedName = name.trim();
  if (!trimmedName) return { ok: false, error: "invalid_name" };

  try {
    const org = await resolveActorAdminOrg(actor, organizationId);
    const [existing] = await db
      .select({ id: groups.id })
      .from(groups)
      .where(and(eq(groups.organizationId, org.organizationId), eq(groups.number, number)))
      .limit(1);
    if (existing) return { ok: false, error: "number_taken" };

    const [created] = await db
      .insert(groups)
      .values({ organizationId: org.organizationId, number, name: trimmedName, status: "active" })
      .returning();

    await logAudit(org.organizationId, actor.profileId, "create_group", "group", created.id);
    return { ok: true, groupId: created.id };
  } catch (err) {
    if (err instanceof ForbiddenError || err instanceof UnauthenticatedError) return { ok: false, error: "forbidden" };
    console.error("[admin] createGroupAction:", err instanceof Error ? err.message : "unknown error");
    return { ok: false, error: "server_error" };
  }
}

export async function createGroupFormAction(formData: FormData): Promise<void> {
  const number = Number(formData.get("number"));
  const name = String(formData.get("name") ?? "");
  const result = await createGroupAction(number, name);
  revalidatePath("/admin");
  if (result.ok) revalidatePath(`/admin/groups/${result.groupId}`);
}

type MeetingRow = typeof meetings.$inferSelect;

/**
 * Wires up every one of the organization's real form types (point_a, goals, weekly,
 * post_meeting, final — whichever actually have a published version; a type with none yet is
 * skipped, not an error) into this new cycle, mirroring server/db/seed.ts's synthetic pattern
 * but reading the org's already-authored real content instead of creating any:
 * - point_a: one cycle-level assignment (no meeting), available immediately.
 * - goals: one cycle-level assignment, available from meeting 1's date.
 * - weekly: one per meeting 3-12, available from the prior meeting's date.
 * - post_meeting: one per meeting 2-12, available from that meeting's date.
 * - final: one assignment on meeting 12, available from meeting 12's date.
 * Every assignment's closeAt is left null (never auto-expires) — admin has full manual open/close
 * control via the group page's buttons at any time; nothing here ever auto-blocks a participant.
 */
export async function wireUpAssignmentsForCycle(organizationId: string, cycleId: string, meetingRows: MeetingRow[]): Promise<void> {
  // Idempotent: a cycle created before this function existed (or any other case where this ever
  // runs twice for the same cycle) must not get duplicate assignments — skip entirely rather than
  // partially re-wiring if anything is already there.
  const [existing] = await db.select({ id: formAssignments.id }).from(formAssignments).where(eq(formAssignments.cycleId, cycleId)).limit(1);
  if (existing) return;

  const templates = await db.select().from(formTemplates).where(eq(formTemplates.organizationId, organizationId));
  // Was one query per template (one extra round trip per form type — small in count but each one
  // pays the full cross-region latency). Batched to a single query across all template ids, with
  // the highest version number per type winning if a template somehow has more than one
  // published version at once (shouldn't normally happen — published versions are meant to be
  // immutable per the schema's own comment — but the old per-template `.limit(1)` had no
  // ordering at all, i.e. picked an arbitrary one in that case; ordering by version desc is
  // strictly more defined, never less correct).
  const versionByType = new Map<string, string>();
  const templateIds = templates.map((t) => t.id);
  if (templateIds.length > 0) {
    const versionRows = await db
      .select({ templateId: formVersions.templateId, id: formVersions.id, version: formVersions.version })
      .from(formVersions)
      .where(and(inArray(formVersions.templateId, templateIds), eq(formVersions.status, "published")))
      .orderBy(desc(formVersions.version));
    const versionByTemplate = new Map<string, string>();
    for (const v of versionRows) {
      if (!versionByTemplate.has(v.templateId)) versionByTemplate.set(v.templateId, v.id);
    }
    for (const template of templates) {
      const versionId = versionByTemplate.get(template.id);
      if (versionId) versionByType.set(template.type, versionId);
    }
  }

  const rows: (typeof formAssignments.$inferInsert)[] = [];

  const pointAVersionId = versionByType.get("point_a");
  if (pointAVersionId) {
    rows.push({ versionId: pointAVersionId, cycleId, meetingId: null, openAt: new Date(), closeAt: null, required: true, latePolicy: "allowed_marked_late" });
  }

  const goalsVersionId = versionByType.get("goals");
  if (goalsVersionId && meetingRows[0]) {
    rows.push({ versionId: goalsVersionId, cycleId, meetingId: null, openAt: meetingRows[0].scheduledAt, closeAt: null, required: true, latePolicy: "allowed_marked_late" });
  }

  const weeklyVersionId = versionByType.get("weekly");
  if (weeklyVersionId) {
    for (const meeting of meetingRows.slice(2)) {
      const priorMeeting = meetingRows[meeting.number - 2];
      rows.push({
        versionId: weeklyVersionId,
        cycleId,
        meetingId: meeting.id,
        openAt: priorMeeting?.scheduledAt ?? meeting.scheduledAt,
        closeAt: null,
        required: true,
        latePolicy: "allowed_marked_late",
      });
    }
  }

  const postMeetingVersionId = versionByType.get("post_meeting");
  if (postMeetingVersionId) {
    for (const meeting of meetingRows.slice(1)) {
      rows.push({ versionId: postMeetingVersionId, cycleId, meetingId: meeting.id, openAt: meeting.scheduledAt, closeAt: null, required: true, latePolicy: "allowed_marked_late" });
    }
  }

  const finalVersionId = versionByType.get("final");
  const lastMeeting = meetingRows[meetingRows.length - 1];
  if (finalVersionId && lastMeeting) {
    rows.push({ versionId: finalVersionId, cycleId, meetingId: lastMeeting.id, openAt: lastMeeting.scheduledAt, closeAt: null, required: true, latePolicy: "allowed_marked_late" });
  }

  if (rows.length > 0) await db.insert(formAssignments).values(rows);
}

export type CreateCycleResult = { ok: true; cycleId: string } | { ok: false; error: string };

/** Creates a cycle and its 12 weekly meetings, every 7 days from startOn at the same time of day
 * confirmed by the real participant agreement (17:00 Asia/Almaty, Tuesdays by convention — but
 * this doesn't hard-require Tuesday specifically, it just repeats whatever weekday startOn is).
 * Also wires up every real form type the organization has authored (see
 * wireUpAssignmentsForCycle) so the group page's "Анкеты цикла" list is populated immediately —
 * without this, the cycle would exist but there would be nothing for admin to open/close at all.
 * A group can have at most one *active* cycle at a time in the current UI/queries, so this
 * refuses to create a second one instead of silently allowing an ambiguous state. */
/**
 * Enrolls every currently-active participant of a group into a cycle of that group.
 * Confirmed live (2026-08-06) that this was missing entirely: createCycleAction created the
 * cycle/meetings/assignments but never enrolled anyone already in the group — only
 * addParticipantAction created a cycleEnrollments row, and only for people added AFTER a cycle
 * already existed. Every one of Группа 1's 12 real participants (added to the group, then the
 * cycle was created afterwards — the normal order of operations) had zero cycle_enrollments
 * rows as a result: /cycle showed "Цикл ещё не назначен" for every one of them, which is what
 * "boss doesn't see quizzes, nothing opens" actually was — the assignment-status bug fixed
 * alongside this one was real too, but nobody without an enrollment ever got far enough to hit
 * it. onConflictDoNothing makes this safe to call again (e.g. from a backfill) without
 * duplicating rows for members already enrolled.
 */
export async function enrollExistingMembersForCycle(groupId: string, cycleId: string): Promise<void> {
  const activeMembers = await db
    .select({ id: groupMemberships.id })
    .from(groupMemberships)
    .where(and(eq(groupMemberships.groupId, groupId), eq(groupMemberships.role, "participant"), eq(groupMemberships.status, "active")));
  if (activeMembers.length === 0) return;

  await db
    .insert(cycleEnrollments)
    .values(activeMembers.map((m) => ({ cycleId, groupMembershipId: m.id })))
    .onConflictDoNothing({ target: [cycleEnrollments.cycleId, cycleEnrollments.groupMembershipId] });
}

export async function createCycleAction(groupId: string, number: number, startOn: string): Promise<CreateCycleResult> {
  let actor;
  try {
    actor = await requireAuthenticated();
  } catch {
    return { ok: false, error: "forbidden" };
  }

  if (!Number.isSafeInteger(number) || number < 0) return { ok: false, error: "invalid_number" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startOn) || Number.isNaN(Date.parse(startOn))) return { ok: false, error: "invalid_date" };

  try {
    const group = await requireManagedGroup(actor, groupId);

    const [existingActive] = await db
      .select({ id: cycles.id })
      .from(cycles)
      .where(and(eq(cycles.groupId, groupId), eq(cycles.status, "active")))
      .limit(1);
    if (existingActive) return { ok: false, error: "active_cycle_exists" };

    const [existingNumber] = await db
      .select({ id: cycles.id })
      .from(cycles)
      .where(and(eq(cycles.groupId, groupId), eq(cycles.number, number)))
      .limit(1);
    if (existingNumber) return { ok: false, error: "number_taken" };

    const [cycle] = await db
      .insert(cycles)
      .values({ groupId, number, startOn, timezone: "Asia/Almaty", status: "active" })
      .returning();

    const first = new Date(`${startOn}T12:00:00.000Z`); // 17:00 Asia/Almaty (UTC+5) = 12:00 UTC
    const meetingRows = await db
      .insert(meetings)
      .values(
        Array.from({ length: 12 }, (_, i) => {
          const scheduledAt = new Date(first);
          scheduledAt.setUTCDate(scheduledAt.getUTCDate() + i * 7);
          return { cycleId: cycle.id, number: i + 1, scheduledAt, status: "scheduled" as const };
        })
      )
      .returning();
    meetingRows.sort((a, b) => a.number - b.number);

    await Promise.all([
      wireUpAssignmentsForCycle(group.organizationId, cycle.id, meetingRows),
      enrollExistingMembersForCycle(groupId, cycle.id),
    ]);

    await logAudit(group.organizationId, actor.profileId, "create_cycle", "cycle", cycle.id);
    return { ok: true, cycleId: cycle.id };
  } catch (err) {
    if (err instanceof ForbiddenError || err instanceof UnauthenticatedError) return { ok: false, error: "forbidden" };
    console.error("[admin] createCycleAction:", err instanceof Error ? err.message : "unknown error");
    return { ok: false, error: "server_error" };
  }
}

export async function createCycleFormAction(groupId: string, formData: FormData): Promise<void> {
  const number = Number(formData.get("number"));
  const startOn = String(formData.get("startOn") ?? "");
  await createCycleAction(groupId, number, startOn);
  revalidatePath(`/admin/groups/${groupId}`);
}

export type AddParticipantResult = { ok: true; password: string } | { ok: false; error: string };

/** Admin self-service equivalent of scripts/import-participants for one person at a time:
 * creates a profile + group membership (+ cycle enrollment, if the group has an active cycle)
 * and immediately issues an initial password — mirrors resetParticipantPasswordAction's
 * show-once, never-logged, forced-change-on-first-login contract. Never touches an existing
 * profile; a phone/email collision is refused, not silently merged (same identity discipline
 * as the CSV importer and the historical-progress importer). */
export async function addParticipantAction(
  groupId: string,
  fullName: string,
  phoneRaw: string,
  role: "participant" | "facilitator"
): Promise<AddParticipantResult> {
  let actor;
  try {
    actor = await requireAuthenticated();
  } catch {
    return { ok: false, error: "forbidden" };
  }

  const trimmedName = fullName.trim();
  if (!trimmedName) return { ok: false, error: "invalid_name" };
  const phone = normalizePhone(phoneRaw);
  if (!phone) return { ok: false, error: "invalid_phone" };
  if (role !== "participant" && role !== "facilitator") return { ok: false, error: "invalid_role" };

  try {
    const group = await requireManagedGroup(actor, groupId);

    const [existingPhone] = await db.select({ id: profiles.id }).from(profiles).where(eq(profiles.phone, phone)).limit(1);
    if (existingPhone) return { ok: false, error: "phone_taken" };

    const password = generateInitialPassword();
    const passwordHash = await hashPassword(password);
    // Every admin-created account needs a unique, well-formed email even before a real one is
    // known — this placeholder is never used for login (phone + password is) or contact; a real
    // email can be set later the same way scripts/import-participants updates one.
    const placeholderEmail = `participant-${phone.replace(/[^0-9]/g, "")}@no-email.forumgroups.kz`;

    const [profile] = await db
      .insert(profiles)
      .values({
        fullName: trimmedName,
        email: placeholderEmail,
        phone,
        passwordHash,
        mustChangePassword: true,
        accessStatus: "active",
      })
      .returning();

    const [membership] = await db
      .insert(groupMemberships)
      .values({ groupId, profileId: profile.id, role, status: "active" })
      .returning();

    if (role === "participant") {
      const [activeCycle] = await db
        .select({ id: cycles.id })
        .from(cycles)
        .where(and(eq(cycles.groupId, groupId), eq(cycles.status, "active")))
        .limit(1);
      if (activeCycle) {
        await db.insert(cycleEnrollments).values({ cycleId: activeCycle.id, groupMembershipId: membership.id });
      }
    }

    await logAudit(group.organizationId, actor.profileId, "add_participant", "profile", profile.id);
    return { ok: true, password };
  } catch (err) {
    if (err instanceof ForbiddenError || err instanceof UnauthenticatedError) return { ok: false, error: "forbidden" };
    console.error("[admin] addParticipantAction:", err instanceof Error ? err.message : "unknown error");
    return { ok: false, error: "server_error" };
  }
}

// Question types an admin is allowed to directly correct on an already-submitted weekly report.
// Deliberately not every type: the dynamic per-commitment fields (last_commitments,
// commitment_status, commitment_result) are tied 1:1 to rows in the separate `commitments` table
// with their own status/provenance, not just a form_answers value — editing those safely needs
// its own mechanism, scoped out of this first pass. system_field/read_only_text/date(meeting_date)
// are computed or schedule-derived, never real answers to correct.
const EDITABLE_ANSWER_TYPES = new Set(["long_text", "scale", "single_choice", "dynamic_metric_inputs"]);

export type UpdateAnswerResult = { ok: true } | { ok: false; error: string };

/**
 * Direct admin correction of one answer on an already-submitted weekly report — same rationale as
 * updateGoalAsAdminAction above (fix a typo or a mis-entered number without routing the
 * participant through the form again), scoped for now to the weekly report only and to the
 * question types listed in EDITABLE_ANSWER_TYPES (re-checked server-side, not just hidden in the
 * UI — this is a plain server action, reachable directly). The weekly PDF report and this viewer
 * both read form_answers fresh on every request, so a correction here is visible everywhere
 * immediately — no separate "regenerate" step.
 */
export async function updateSubmissionAnswerAction(submissionId: string, questionId: string, value: unknown): Promise<UpdateAnswerResult> {
  let actor;
  try {
    actor = await requireAuthenticated();
  } catch {
    return { ok: false, error: "forbidden" };
  }

  try {
    const [row] = await db
      .select({
        enrollmentId: formSubmissions.enrollmentId,
        formType: formTemplates.type,
        questionType: formQuestions.type,
        groupId: cycles.groupId,
      })
      .from(formSubmissions)
      .innerJoin(formAssignments, eq(formSubmissions.assignmentId, formAssignments.id))
      .innerJoin(formVersions, eq(formAssignments.versionId, formVersions.id))
      .innerJoin(formTemplates, eq(formVersions.templateId, formTemplates.id))
      .innerJoin(cycleEnrollments, eq(formSubmissions.enrollmentId, cycleEnrollments.id))
      .innerJoin(cycles, eq(cycleEnrollments.cycleId, cycles.id))
      .innerJoin(formQuestions, eq(formQuestions.id, questionId))
      .where(eq(formSubmissions.id, submissionId))
      .limit(1);
    if (!row) return { ok: false, error: "not_found" };
    if (row.formType !== "weekly" || !EDITABLE_ANSWER_TYPES.has(row.questionType)) return { ok: false, error: "forbidden" };

    const group = await requireManagedGroup(actor, row.groupId);

    await db
      .insert(formAnswers)
      .values({ submissionId, questionId, value, revision: 1 })
      .onConflictDoUpdate({
        target: [formAnswers.submissionId, formAnswers.questionId],
        set: { value, savedAt: new Date() },
      });

    await logAudit(group.organizationId, actor.profileId, "answer_edited_by_admin", "form_answer", questionId);

    revalidatePath(`/admin/groups/${row.groupId}/participants/${row.enrollmentId}/submissions/${submissionId}`);
    return { ok: true };
  } catch (err) {
    if (err instanceof ForbiddenError || err instanceof UnauthenticatedError) return { ok: false, error: "forbidden" };
    console.error("[admin] updateSubmissionAnswerAction:", err instanceof Error ? err.message : "unknown error");
    return { ok: false, error: "server_error" };
  }
}
