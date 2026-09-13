import { redirect } from "next/navigation";
import { CaretDown, WarningCircle } from "@phosphor-icons/react/dist/ssr";
import { getCurrentActor } from "../../../../server/auth/current-actor";
import { getActorRoles } from "../../../../server/auth/authorize";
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
  reopenGoalsSubmissionFormAction,
} from "../../../../server/admin/actions";
import { getPendingGoalReviewsForEnrollments } from "../../../../server/goals/queries";
import { PAYMENT_STATUS_LABELS } from "../../../../server/format/labels";
import { classifyAssignmentStatus, type AssignmentStatus } from "../../../../server/next-action/status";
import { ForbiddenError } from "../../../../server/auth/errors";
import { AccountBar } from "../../../_components/AccountBar";
import { IssuePasswordButton } from "./IssuePasswordButton";
import { AddParticipantForm } from "./AddParticipantForm";
import { CreateCycleForm } from "./CreateCycleForm";
import { AdminEditParticipantForm } from "./AdminEditParticipantForm";
import { Card } from "../../../_components/ui/Card";
import { Button } from "../../../_components/ui/Button";
import { StatusPill, paymentTone, type Tone } from "../../../_components/ui/StatusPill";
import { inputClassCompact } from "../../../_components/ui/Input";
import { EmptyState } from "../../../_components/ui/EmptyState";

type AssignmentRow = Awaited<ReturnType<typeof getAssignmentsForCycle>>[number];
type OverrideRow = Awaited<ReturnType<typeof getAssignmentOverridesForCycle>> extends Map<string, infer V> ? V : never;
type SubmissionMatrix = Awaited<ReturnType<typeof getSubmissionMatrixForCycle>>;

const MATRIX_CELL: Record<string, { symbol: string; className: string; title: string }> = {
  completed: { symbol: "✓", className: "text-brass", title: "Отправлено" },
  draft: { symbol: "…", className: "text-mute", title: "Черновик" },
  available: { symbol: "–", className: "text-mute/50", title: "Открыто, не начато" },
  overdue: { symbol: "✕", className: "text-[#e0a08f]", title: "Не отправлено, срок истёк" },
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
      <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-mute mb-3">Кто заполнил</p>
      <div className="overflow-x-auto rounded-xl border border-line bg-anthracite">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr>
              <th className="sticky left-0 bg-anthracite text-left px-3 py-2.5 text-mute font-normal whitespace-nowrap border-b border-line">
                Участник
              </th>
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
                  <th key={a.assignmentId} className="px-2 py-2.5 text-mute font-normal text-center whitespace-nowrap border-b border-line" title={columnLabel(a)}>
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
            {enrolled.map((p, i) => (
              <tr key={p.enrollmentId} className={i % 2 === 1 ? "bg-ink/40" : ""}>
                <td className="sticky left-0 px-3 py-2 text-sand whitespace-nowrap bg-inherit">{p.fullName}</td>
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
        <select name="assignmentId" className={inputClassCompact} defaultValue="" required>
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
        <Button name="mode" value="open" type="submit" variant="utility" size="xs">
          Открыть для участника
        </Button>
        <Button name="mode" value="close" type="submit" variant="utility" size="xs">
          Закрыть для участника
        </Button>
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
                <button name="mode" value="clear" type="submit" className="text-mute underline hover:text-sand transition-colors">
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

const GROUP_STATUS_TONE: Record<AssignmentStatus, Tone> = {
  unavailable: "muted",
  available: "neutral",
  overdue: "warning",
  draft: "neutral",
  completed: "positive",
};

/** One row in the "Анкеты цикла" list — the open/close toggle, unchanged in behavior, just
 * pulled out so it can be reused inside each meeting's accordion body. */
function AssignmentRowItem({ a, groupId, now }: { a: AssignmentRow; groupId: string; now: Date }) {
  const status = classifyAssignmentStatus({ openAt: a.openAt, closeAt: a.closeAt, submissionStatus: null, now });
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 px-3">
      <div className="min-w-0">
        <p className="text-sand text-sm truncate">{a.formName}</p>
      </div>
      <div className="flex-none flex items-center gap-2">
        <StatusPill tone={GROUP_STATUS_TONE[status]}>
          {status === "unavailable" ? "недоступен" : status === "available" ? "доступен" : "просрочен"}
        </StatusPill>
        {/* Only the button that would actually change something is shown — both always
            showing meant clicking "Открыть" on an already-open assignment (the common case
            once goals/point_a open automatically) produced zero visible change, which read
            as "the button doesn't work". */}
        {(status === "unavailable" || status === "overdue") && (
          <form action={setAssignmentAvailabilityFormAction.bind(null, a.assignmentId, "open", groupId)}>
            <Button type="submit" variant="utility" size="xs">
              Открыть
            </Button>
          </form>
        )}
        {(status === "available" || status === "draft" || status === "completed") && (
          <form action={setAssignmentAvailabilityFormAction.bind(null, a.assignmentId, "close", groupId)}>
            <Button type="submit" variant="utility" size="xs">
              Закрыть
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}

/** Groups the flat assignment list by meeting so an admin scans 12 headers instead of ~24
 * individual rows. Native <details>/<summary> — no client JS needed to expand/collapse, works
 * the same with JS disabled, and each meeting keeps its own open/closed state independently. */
function AssignmentsByMeeting({ assignments, groupId, now }: { assignments: AssignmentRow[]; groupId: string; now: Date }) {
  const withMeeting = assignments.filter((a) => a.meetingNumber !== null);
  const withoutMeeting = assignments.filter((a) => a.meetingNumber === null);

  const byMeeting = new Map<number, AssignmentRow[]>();
  for (const a of withMeeting) {
    const list = byMeeting.get(a.meetingNumber!) ?? [];
    list.push(a);
    byMeeting.set(a.meetingNumber!, list);
  }
  const meetingNumbers = [...byMeeting.keys()].sort((x, y) => x - y);

  return (
    <div className="flex flex-col gap-2">
      {withoutMeeting.length > 0 && (
        <div className="rounded-xl border border-line bg-anthracite overflow-hidden">
          <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-mute px-3 pt-2.5">До встреч</p>
          <div className="divide-y divide-line">
            {withoutMeeting.map((a) => (
              <AssignmentRowItem key={a.assignmentId} a={a} groupId={groupId} now={now} />
            ))}
          </div>
        </div>
      )}
      {meetingNumbers.map((num) => {
        const items = byMeeting.get(num)!;
        const statuses = items.map((a) => classifyAssignmentStatus({ openAt: a.openAt, closeAt: a.closeAt, submissionStatus: null, now }));
        const openCount = statuses.filter((s) => s !== "unavailable").length;
        const hasOverdue = statuses.includes("overdue");
        // Default-expand a meeting that has something actionable right now; a fully-future
        // meeting (everything still "unavailable") starts collapsed — nothing to do there yet.
        const defaultOpen = openCount > 0;
        return (
          <details key={num} className="rounded-xl border border-line bg-anthracite overflow-hidden group" open={defaultOpen}>
            <summary className="flex items-center justify-between gap-3 px-3 py-2.5 cursor-pointer select-none list-none">
              <span className="flex items-center gap-2">
                <CaretDown size={13} className="text-mute transition-transform group-open:rotate-180" />
                <span className="font-serif text-sm">Встреча {num}</span>
              </span>
              <span className="flex items-center gap-2 text-[11px] text-mute tabular-nums">
                {hasOverdue && <WarningCircle size={13} className="text-[#e0a08f]" />}
                {openCount}/{items.length} открыто
              </span>
            </summary>
            <div className="divide-y divide-line border-t border-line">
              {items.map((a) => (
                <AssignmentRowItem key={a.assignmentId} a={a} groupId={groupId} now={now} />
              ))}
            </div>
          </details>
        );
      })}
    </div>
  );
}

export default async function AdminGroupPage({ params }: { params: { groupId: string } }) {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");
  const roles = await getActorRoles(actor!);

  let group;
  try {
    group = await requireManagedGroup(actor!, params.groupId);
  } catch (err) {
    if (err instanceof ForbiddenError) {
      return (
        <main className="min-h-screen p-8 max-w-[560px] mx-auto">
          <AccountBar actor={actor!} roles={roles} />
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
  // Depends on roster's enrollment ids, so it can't join the batch above — one extra query,
  // batched itself (see getPendingGoalReviewsForEnrollments) rather than per-participant.
  const pendingGoalReviews = await getPendingGoalReviewsForEnrollments(
    roster.map((p) => p.enrollmentId).filter((id): id is string => id !== null)
  );

  return (
    <main className="min-h-screen p-6 sm:p-8 max-w-[720px] mx-auto pb-16">
      <div className="step-enter">
        <AccountBar actor={actor!} roles={roles} />
        <a href="/admin" className="text-xs text-mute underline hover:text-sand transition-colors">
          ← Админка
        </a>
        <h1 className="font-serif text-h3 mt-2 mb-6">{group.name}</h1>

        {!cycle && <CreateCycleForm groupId={group.id} />}

        <section className="mb-8">
          <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-mute mb-3">Участники</p>
          <div className="flex flex-col gap-3">
            {roster.length === 0 && <EmptyState title="В этой группе пока нет участников." />}
            {roster.map((p) => (
              <Card key={p.membershipId} padding="sm">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <p className="font-serif text-base truncate">{p.fullName}</p>
                      {p.accessStatus !== "active" && <StatusPill tone="warning">деактивирован</StatusPill>}
                    </div>
                    <p className="text-xs text-mute truncate">
                      {p.phone ?? p.email} · {p.company ?? "компания не указана"}
                    </p>
                  </div>
                  {p.paymentId && (
                    <StatusPill tone={p.paymentStatus ? paymentTone(p.paymentStatus) : "muted"}>
                      {p.paymentStatus ? PAYMENT_STATUS_LABELS[p.paymentStatus] ?? p.paymentStatus : "—"}
                    </StatusPill>
                  )}
                </div>

                {p.enrollmentId !== null && pendingGoalReviews.has(p.enrollmentId) && (
                  <div className="mb-3 flex items-center justify-between gap-3 rounded-lg border border-brass/40 bg-brass/10 px-3 py-2">
                    <span className="text-xs text-sand">Запросил(а) пересмотр главной цели</span>
                    <form action={reopenGoalsSubmissionFormAction.bind(null, p.enrollmentId, group.id)}>
                      <Button type="submit" variant="utility" size="xs">
                        Переоткрыть анкету цели
                      </Button>
                    </form>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 items-center">
                  {p.accessStatus === "active" ? (
                    <form action={deactivateProfileFormAction.bind(null, p.membershipId, group.id)}>
                      <Button type="submit" variant="utility" size="xs" className="!text-[#e0a08f] hover:!border-[#e0a08f]/50">
                        Деактивировать
                      </Button>
                    </form>
                  ) : (
                    <form action={reactivateProfileFormAction.bind(null, p.membershipId, group.id)}>
                      <Button type="submit" variant="utility" size="xs">
                        Восстановить доступ
                      </Button>
                    </form>
                  )}
                  <IssuePasswordButton membershipId={p.membershipId} fullName={p.fullName} />
                  {p.enrollmentId !== null && (
                    <Button href={`/admin/groups/${group.id}/participants/${p.enrollmentId}`} variant="utility" size="xs">
                      Смотреть анкеты
                    </Button>
                  )}
                  {p.paymentId &&
                    (["paid", "pending", "overdue"] as const)
                      .filter((s) => s !== p.paymentStatus)
                      .map((s) => (
                        <form key={s} action={setPaymentStatusFormAction.bind(null, p.paymentId!, s, group.id)}>
                          <Button type="submit" variant="utility" size="xs">
                            → {PAYMENT_STATUS_LABELS[s]}
                          </Button>
                        </form>
                      ))}
                </div>
                <div className="mt-2">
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
              </Card>
            ))}
          </div>
          <AddParticipantForm groupId={group.id} />
        </section>

        {cycle && (
          <section className="mb-8">
            <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-mute mb-3">Анкеты цикла</p>
            <AssignmentsByMeeting assignments={assignments} groupId={group.id} now={now} />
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
      </div>
    </main>
  );
}

export const dynamic = "force-dynamic";
