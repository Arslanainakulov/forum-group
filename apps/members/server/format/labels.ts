import type { AssignmentStatus } from "../next-action/status";

export const ASSIGNMENT_STATUS_LABELS: Record<AssignmentStatus, string> = {
  unavailable: "Недоступен",
  available: "Доступен",
  draft: "Черновик",
  completed: "Выполнен",
  overdue: "Просрочен",
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  paid: "Оплачено",
  pending: "Ожидается",
  overdue: "Просрочено",
};

export const COMMITMENT_STATUS_LABELS: Record<string, string> = {
  open: "в работе",
  completed: "выполнено",
  overdue: "просрочено",
  cancelled: "отменено",
};
