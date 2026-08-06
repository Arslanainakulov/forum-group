import { redirect } from "next/navigation";
import { getCurrentActor } from "../../../../server/auth/current-actor";
import {
  requireManagedGroup,
  getAdminRosterForGroup,
  getAssignmentsForCycle,
  getActiveCycleForGroup,
  getAssignmentOverridesForCycle,
  getSubmissionMatrixForCycle,
} from "../../../../server/admin/queries";
import {
  setPaymentStatusFormAction,
  deactivateProfileFormAction,
  reactivateProfileFormAction,
  setAssignmentAvailabilityFormAction,
  setAssignmentOverrideFormAction,
} from "../../../../server/admin/actions";
import { ASSIGNMENT_STATUS_LABELS, PAYMENT_STATUS_LABELS } from "../../../../server/format/labels";
import { classifyAssignmentStatus } from "../../../../server/next-action/status";
import { ForbiddenError } from "../../../../server/auth/errors";
import { AccountBar } from "../../../_components/AccountBar";
import { IssuePasswordButton } from "./IssuePasswordButton";
import { AddParticipantForm } from "./AddParticipantForm";
import { CreateCycleForm } from "./CreateCycleForm";
import { AdminEditParticipantForm } from "./AdminEditParticipantForm";

type AssignmentRow = Awaited<ReturnType<typeof getAssignmentsForCycle>>[number];
type OverrideRow = Awaited<ReturnType<typeof getAssignmentOverridesForCycle>> extends Map<string, infer V> ? V : never;
type SubmissionMatrix = Awaited<ReturnType<typeof getSubmissionMatrixForCycle>>;

const MATRIX_CELL: Record<string, { symbol: string; className: string; title: string }> = {
  completed: { symbol: "✓", className: "text-brass", title: "Отправлено" },
  draft: { symbol: "…", className: "text-mute", title: "Черновик" },
  available: { symbol: "–", className: "text-mute/50", title: "Открыто, не начато" },
  overdue: { symbol: "✕", className: "text-bordeaux", title: "Не отправлено, срок истёк" },
  unavailable: { symbol: "", className: "text-mute/30", title: "Закрыто для этого участника" },
};

/** Who filled which quiz, at a glance — an admin previously had to open each participant's card
 * one at a time to find this out. Columns are exactly the assignments already shown open/closed
 * below (group-level status, same source of truth); each cell is that ONE participant's own
 * status (their own override + own submission, same classifyAssignmentStatus everything else in
 * the app uses) so a per-participant pacing override still shows correctly even though the
 * column itself is scoped by the group-level state. */
function CompletionMatrix({
  roster,
  assignments,
  matrix,
  overridesByEnrollment,
  now,
}: {
  roster: Array<{ enrollmentId: string | null; fullName: string }>;
  assignments: AssignmentRow[];
  matrix: SubmissionMatrix;
  overridesByEnrollment: Map<string, OverrideRow>;
  now: Date;
}) {
  const enrolled = roster.filter((p): p is typeof p & { enrollmentId: string } => p.enrollmentId !== null);
  if (enrolled.length === 0 || assignments.length === 0) return null;

  const columnLabel = (a: AssignmentRow) => `${a.formName}${a.meetingNumber ? ` · вст. ${a.meetingNumber}` : ""}`;

  return (
    <section className="mb-8">
      <h2 className="text-xs uppercase tracking-wide text-mute mb-3">Кто заполнил</h2>
      <div className="overflow-x-auto rounded border border-line bg-anthracite">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="border-b border-line">
              <th className="text-left px-3 py-2 text-mute font-normal whitespace-nowrap">Участник</th>
              {assignments.map((a) => {
                const overridesForAssignment = enrolled.filter((p) => {
                  const submission = matrix.get(p.enrollmentId)?.get(a.assignmentId);
                  const override = overridesByEnrollment.get(p.enrollmentId)?.find((o) => o.assignmentId === a.assignmentId);
                  const status = classifyAssignmentStatus({
                    openAt: a.openAt,
                    closeAt: a.closeAt,
                    submissionStatus: (submission?.status as "draft" | "submitted" | "reopened" | undefined) ?? null,
                    now,
                    override: override?.forceAvailable,
                  });
                  return status === "completed";
                });
                return (
                  <th key={a.assignmentId} className="px-2 py-2 text-mute font-normal text-center whitespace-nowrap" title={columnLabel(a)}>
                    <div className="max-w-[90px] truncate mx-auto">{columnLabel(a)}</div>
                    <div className="text-[10px] text-mute/70 tabular-nums">
                      {overridesForAssignment.length}/{enrolled.length}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {enrolled.map((p) => (
              <tr key={p.enrollmentId} className="border-b border-line last:border-0">
                <td className="px-3 py-2 text-sand whitespace-nowrap">{p.fullName}</td>
                {assignments.map((a) => {
                  const submission = matrix.get(p.enrollmentId)?.get(a.assignmentId);
                  const override = overridesByEnrollment.get(p.enrollmentId)?.find((o) => o.assignmentId === a.assignmentId);
                  const status = classifyAssignmentStatus({
                    openAt: a.openAt,
                    closeAt: a.closeAt,
                    submissionStatus: (submission?.status as "draft" | "submitted" | "reopened" | undefined) ?? null,
                    now,
                    override: override?.forceAvailable,
                  });
                  const cell = MATRIX_CELL[status] ?? MATRIX_CELL.available;
                  return (
                    <td key={a.assignmentId} className={`px-2 py-2 text-center ${cell.className}`} title={cell.title}>
                      {cell.symbol}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-mute mt-2">
        ✓ отправлено · … черновик · – открыто, не начато · ✕ не отправлено, срок истёк
      </p>
    </section>
  );
}

/** Lets admin open/close one specific assignment for just this participant — the mechanism
 * behind individually-paced progress instead of the whole group moving in lockstep. */
function ParticipantPacing({
  enrollmentId,
  groupId,
  assignments,
  overrides,
}: {
  enrollmentId: string;
  groupId: string;
  assignments: AssignmentRow[];
  overrides: OverrideRow;
}) {
  return (
    <div className="mt-3 pt-3 border-t border-line">
      <p className="text-[11px] uppercase tracking-wide text-mute mb-2">
        Индивидуальный темп — открыть конкретную анкету только этому участнику
      </p>
      <form
        action={setAssignmentOverrideFormAction.bind(null, enrollmentId, groupId)}
        className="flex flex-wrap gap-2 items-center"
      >
        <select
          name="assignmentId"
          className="px-2 py-1 rounded bg-ink border border-line text-xs text-sand"
          defaultValue=""
          required
        >
          <option value="" disabled>
            Выбрать анкету…
          </option>
          {assignments.map((a) => (
            <option key={a.assignmentId} value={a.assignmentId}>
              {a.formName}
              {a.meetingNumber ? ` · встреча ${a.meetingNumber}` : ""}
            </option>
          ))}
        </select>
        <button name="mode" value="open" type="submit" className="px-2 py-1 rounded border border-line text-xs text-sand">
          Открыть для участника
        </button>
        <button name="mode" value="close" type="submit" className="px-2 py-1 rounded border border-line text-xs text-sand">
          Закрыть для участника
        </button>
      </form>
      {overrides.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1">
          {overrides.map((o) => (
            <li key={o.assignmentId} className="flex items-center justify-between text-xs">
              <span className="text-mute">
                {o.forceAvailable ? "Индивидуально открыто" : "Индивидуально закрыто"}: {o.formName}
                {o.meetingNumber ? ` · встреча ${o.meetingNumber}` : ""}
              </span>
              <form action={setAssignmentOverrideFormAction.bind(null, enrollmentId, groupId)}>
                <input type="hidden" name="assignmentId" value={o.assignmentId} />
                <button name="mode" value="clear" type="submit" className="text-mute underline hover:text-sand">
                  Сбросить
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default async function AdminGroupPage({ params }: { params: { groupId: string } }) {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  let group;
  try {
    group = await requireManagedGroup(actor!, params.groupId);
  } catch (err) {
    if (err instanceof ForbiddenError) {
      return (
        <main className="min-h-screen p-8 max-w-[560px] mx-auto">
          <AccountBar />
          <p className="text-sand">Группа не найдена или не относится к вашей организации.</p>
        </main>
      );
    }
    throw err;
  }

  const cycle = await getActiveCycleForGroup(group.id);
  const [roster, assignments, overridesByEnrollment, submissionMatrix] = await Promise.all([
    getAdminRosterForGroup(group.id, cycle?.id ?? null),
    cycle ? getAssignmentsForCycle(cycle.id) : Promise.resolve([]),
    cycle
      ? getAssignmentOverridesForCycle(cycle.id)
      : Promise.resolve(new Map<string, OverrideRow>()),
    cycle ? getSubmissionMatrixForCycle(cycle.id) : Promise.resolve(new Map<string, Map<string, { status: string; submittedAt: Date | null }>>()),
  ]);

  const now = new Date();
  const openAssignments = assignments.filter(
    (a) => classifyAssignmentStatus({ openAt: a.openAt, closeAt: a.closeAt, submissionStatus: null, now }) !== "unavailable"
  );

  return (
    <main className="min-h-screen p-6 sm:p-8 max-w-[720px] mx-auto pb-16">
      <AccountBar />
      <a href="/admin" className="text-xs text-mute underline">
        ← Админка
      </a>
      <h1 className="font-serif text-h3 mt-2 mb-6">{group.name}</h1>

      {!cycle && <CreateCycleForm groupId={group.id} />}

      <section className="mb-8">
        <h2 className="text-xs uppercase tracking-wide text-mute mb-3">Участники</h2>
        <div className="flex flex-col gap-3">
          {roster.map((p) => (
            <div key={p.membershipId} className="rounded border border-line bg-anthracite p-4">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <p className="font-serif text-base">{p.fullName}</p>
                  <p className="text-xs text-mute">
                    {p.phone ?? p.email} · {p.company ?? "компания не указана"}
                  </p>
                </div>
                <span className="text-xs text-sand">
                  {p.accessStatus === "active" ? "активен" : "деактивирован"}
                </span>
              </div>
              <div className="flex flex-wrap gap-2 items-center">
                {p.accessStatus === "active" ? (
                  <form action={deactivateProfileFormAction.bind(null, p.membershipId, group.id)}>
                    <button type="submit" className="px-3 py-1 rounded border border-line text-xs text-bordeaux">
                      Деактивировать
                    </button>
                  </form>
                ) : (
                  <form action={reactivateProfileFormAction.bind(null, p.membershipId, group.id)}>
                    <button type="submit" className="px-3 py-1 rounded border border-line text-xs text-sand">
                      Восстановить доступ
                    </button>
                  </form>
                )}
                {p.paymentId && (
                  <span className="text-xs text-mute ml-2">
                    Оплата: {p.paymentStatus ? PAYMENT_STATUS_LABELS[p.paymentStatus] ?? p.paymentStatus : "—"}
                  </span>
                )}
                {p.paymentId &&
                  (["paid", "pending", "overdue"] as const)
                    .filter((s) => s !== p.paymentStatus)
                    .map((s) => (
                      <form key={s} action={setPaymentStatusFormAction.bind(null, p.paymentId!, s, group.id)}>
                        <button type="submit" className="px-2 py-1 rounded border border-line text-xs text-sand">
                          → {PAYMENT_STATUS_LABELS[s]}
                        </button>
                      </form>
                    ))}
              </div>
              <div className="mt-2 flex items-center gap-3">
                <IssuePasswordButton membershipId={p.membershipId} fullName={p.fullName} />
                {p.enrollmentId !== null && (
                  <a href={`/admin/groups/${group.id}/participants/${p.enrollmentId}`} className="text-xs text-brass underline">
                    Смотреть анкеты
                  </a>
                )}
              </div>
              <div className="mt-1">
                <AdminEditParticipantForm membershipId={p.membershipId} fullName={p.fullName} company={p.company ?? ""} />
              </div>
              {p.enrollmentId !== null && assignments.length > 0 && (
                <ParticipantPacing
                  enrollmentId={p.enrollmentId}
                  groupId={group.id}
                  assignments={assignments}
                  overrides={overridesByEnrollment.get(p.enrollmentId) ?? []}
                />
              )}
            </div>
          ))}
        </div>
        <AddParticipantForm groupId={group.id} />
      </section>

      {cycle && (
        <section>
          <h2 className="text-xs uppercase tracking-wide text-mute mb-3">Анкеты цикла</h2>
          <div className="flex flex-col gap-2">
            {assignments.map((a) => {
              const status = classifyAssignmentStatus({
                openAt: a.openAt,
                closeAt: a.closeAt,
                submissionStatus: null,
                now,
              });
              return (
                <div key={a.assignmentId} className="rounded border border-line bg-anthracite p-3 flex items-center justify-between">
                  <div>
                    <p className="text-sand text-sm">
                      {a.formName}
                      {a.meetingNumber && ` · встреча ${a.meetingNumber}`}
                    </p>
                    <p className="text-xs text-mute">{ASSIGNMENT_STATUS_LABELS[status]}</p>
                  </div>
                  <div className="flex gap-2">
                    {/* Only the button that would actually change something is shown — both
                        always showing meant clicking "Открыть" on an already-open assignment
                        (the common case once goals/point_a open automatically) produced zero
                        visible change, which read as "the button doesn't work". */}
                    {(status === "unavailable" || status === "overdue") && (
                      <form action={setAssignmentAvailabilityFormAction.bind(null, a.assignmentId, "open", group.id)}>
                        <button type="submit" className="px-2 py-1 rounded border border-line text-xs text-sand">
                          Открыть
                        </button>
                      </form>
                    )}
                    {(status === "available" || status === "draft" || status === "completed") && (
                      <form action={setAssignmentAvailabilityFormAction.bind(null, a.assignmentId, "close", group.id)}>
                        <button type="submit" className="px-2 py-1 rounded border border-line text-xs text-sand">
                          Закрыть
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {cycle && (
        <CompletionMatrix
          roster={roster}
          assignments={openAssignments}
          matrix={submissionMatrix}
          overridesByEnrollment={overridesByEnrollment}
          now={now}
        />
      )}
    </main>
  );
}

export const dynamic = "force-dynamic";
