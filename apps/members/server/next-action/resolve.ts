import { and, eq } from "drizzle-orm";
import { db } from "../db/client";
import {
  cycleEnrollments,
  formAssignments,
  formAssignmentOverrides,
  formVersions,
  formTemplates,
  formSubmissions,
  meetings,
} from "../db/schema";
import { classifyAssignmentStatus, type AssignmentStatus } from "./status";

export type FormActionCandidate = {
  assignmentId: string;
  formType: string;
  title: string;
  required: boolean;
  status: AssignmentStatus;
  openAt: Date | null;
  closeAt: Date | null;
  latePolicy: string;
};

export type MeetingCandidate = {
  meetingId: string;
  number: number;
  scheduledAt: Date;
  status: string;
};

export type NextAction =
  | {
      kind: "form";
      assignmentId: string;
      formType: string;
      title: string;
      deadline: Date | null;
      status: "available" | "draft" | "overdue";
    }
  | { kind: "meeting"; meetingId: string; number: number; scheduledAt: Date }
  | { kind: "none" };

function deadlineSortKeyAsc(d: Date | null): number {
  return d ? d.getTime() : Number.POSITIVE_INFINITY;
}

/**
 * Pure decision function — the documented priority order (01-product-analysis.md §"Алгоритм
 * следующего действия"):
 *   1. Unfinished required action with the nearest deadline.
 *   2. Overdue required action, only if late submission is allowed for it.
 *   3. Nearest upcoming meeting.
 *   4. No action.
 * Takes plain data so it's testable without a database (see tests/unit/next-action.test.ts).
 */
export function pickNextAction(
  forms: FormActionCandidate[],
  meetingsList: MeetingCandidate[],
  now: Date
): NextAction {
  const activeRequired = forms.filter(
    (f) => f.required && (f.status === "available" || f.status === "draft")
  );
  if (activeRequired.length > 0) {
    activeRequired.sort(
      (a, b) => deadlineSortKeyAsc(a.closeAt) - deadlineSortKeyAsc(b.closeAt)
    );
    const top = activeRequired[0];
    return {
      kind: "form",
      assignmentId: top.assignmentId,
      formType: top.formType,
      title: top.title,
      deadline: top.closeAt,
      status: top.status as "available" | "draft",
    };
  }

  const overdueAllowed = forms.filter(
    (f) => f.required && f.status === "overdue" && f.latePolicy === "allowed_marked_late"
  );
  if (overdueAllowed.length > 0) {
    // Most recently overdue first (closest to now among the overdue ones).
    overdueAllowed.sort((a, b) => deadlineSortKeyAsc(b.closeAt) - deadlineSortKeyAsc(a.closeAt));
    const top = overdueAllowed[0];
    return {
      kind: "form",
      assignmentId: top.assignmentId,
      formType: top.formType,
      title: top.title,
      deadline: top.closeAt,
      status: "overdue",
    };
  }

  const upcoming = meetingsList
    .filter((m) => m.status !== "cancelled" && m.scheduledAt.getTime() >= now.getTime())
    .sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime());
  if (upcoming.length > 0) {
    const m = upcoming[0];
    return { kind: "meeting", meetingId: m.meetingId, number: m.number, scheduledAt: m.scheduledAt };
  }

  return { kind: "none" };
}

/** Fetches this enrollment's assignments/submissions/meetings and applies pickNextAction. */
export async function resolveNextAction(enrollmentId: string, now = new Date()): Promise<NextAction> {
  const [enrollment] = await db
    .select({ cycleId: cycleEnrollments.cycleId })
    .from(cycleEnrollments)
    .where(eq(cycleEnrollments.id, enrollmentId))
    .limit(1);
  if (!enrollment) return { kind: "none" };

  // These three only depend on enrollment.cycleId/enrollmentId, already resolved above — not on
  // each other — so they run as one round trip instead of three sequential ones. Same for
  // meetingRows below, folded into the same Promise.all.
  const [assignmentRows, submissionRows, overrideRows, meetingRows] = await Promise.all([
    db
      .select({
        assignmentId: formAssignments.id,
        required: formAssignments.required,
        openAt: formAssignments.openAt,
        closeAt: formAssignments.closeAt,
        latePolicy: formAssignments.latePolicy,
        formType: formTemplates.type,
        formName: formTemplates.name,
      })
      .from(formAssignments)
      .innerJoin(formVersions, eq(formAssignments.versionId, formVersions.id))
      .innerJoin(formTemplates, eq(formVersions.templateId, formTemplates.id))
      .where(eq(formAssignments.cycleId, enrollment.cycleId)),
    db
      .select({ assignmentId: formSubmissions.assignmentId, status: formSubmissions.status })
      .from(formSubmissions)
      .where(eq(formSubmissions.enrollmentId, enrollmentId)),
    db
      .select({ assignmentId: formAssignmentOverrides.assignmentId, forceAvailable: formAssignmentOverrides.forceAvailable })
      .from(formAssignmentOverrides)
      .where(eq(formAssignmentOverrides.enrollmentId, enrollmentId)),
    db
      .select({ meetingId: meetings.id, number: meetings.number, scheduledAt: meetings.scheduledAt, status: meetings.status })
      .from(meetings)
      .where(and(eq(meetings.cycleId, enrollment.cycleId))),
  ]);
  const submissionByAssignment = new Map(submissionRows.map((s) => [s.assignmentId, s.status]));
  const overrideByAssignment = new Map(overrideRows.map((o) => [o.assignmentId, o.forceAvailable]));

  const forms: FormActionCandidate[] = assignmentRows.map((a) => {
    const submissionStatus = (submissionByAssignment.get(a.assignmentId) ?? null) as
      | "draft"
      | "submitted"
      | "reopened"
      | null;
    return {
      assignmentId: a.assignmentId,
      formType: a.formType,
      title: a.formName,
      required: a.required,
      openAt: a.openAt,
      closeAt: a.closeAt,
      latePolicy: a.latePolicy,
      status: classifyAssignmentStatus({
        openAt: a.openAt,
        closeAt: a.closeAt,
        submissionStatus,
        now,
        override: overrideByAssignment.get(a.assignmentId),
      }),
    };
  });

  return pickNextAction(
    forms,
    meetingRows.map((m) => ({ meetingId: m.meetingId, number: m.number, scheduledAt: m.scheduledAt, status: m.status })),
    now
  );
}
