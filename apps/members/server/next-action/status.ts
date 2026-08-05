// The 5 states from 05-концепция-«мой-цикл» (PRD §5.3): Недоступен, Доступен, Черновик,
// Выполнен, Просрочен.
export type AssignmentStatus = "unavailable" | "available" | "draft" | "completed" | "overdue";

export type SubmissionStatus = "draft" | "submitted" | "reopened" | null;

export function classifyAssignmentStatus(params: {
  openAt: Date | null;
  closeAt: Date | null;
  submissionStatus: SubmissionStatus;
  now: Date;
  // Admin can force one participant's copy of an assignment open/closed independent of the
  // cycle-wide dates, so a group doesn't have to move through the 12 weeks in lockstep.
  // true = force available, false = force unavailable, undefined = no override, use the dates.
  override?: boolean;
}): AssignmentStatus {
  const { openAt, closeAt, submissionStatus, now, override } = params;

  if (submissionStatus === "submitted") return "completed";
  if (override === false) return "unavailable";
  if (override === true) {
    return submissionStatus === "draft" || submissionStatus === "reopened" ? "draft" : "available";
  }
  if (openAt && now < openAt) return "unavailable";
  if (closeAt && now > closeAt) return "overdue";
  if (submissionStatus === "draft" || submissionStatus === "reopened") return "draft";
  return "available";
}
