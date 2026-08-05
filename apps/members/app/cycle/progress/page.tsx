import { redirect } from "next/navigation";
import { eq, and } from "drizzle-orm";
import { getCurrentActor } from "../../../server/auth/current-actor";
import { getActorRoles, requireParticipantEnrollment } from "../../../server/auth/authorize";
import { db } from "../../../server/db/client";
import { cycleEnrollments, cycles, goals } from "../../../server/db/schema";
import { getSubmissionHistoryForEnrollment, getCommitmentsForEnrollment } from "../../../server/domain/queries";
import { formatShortDate } from "../../../server/format/date";
import { COMMITMENT_STATUS_LABELS } from "../../../server/format/labels";
import { AccountBar } from "../../_components/AccountBar";

const FORM_STATE_LABEL: Record<string, string> = {
  submitted: "отправлено",
  draft: "черновик",
  reopened: "переоткрыто",
};

export default async function ProgressPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const roles = await getActorRoles(actor!);
  const membership = roles.participantGroups[0];
  if (!membership) {
    return (
      <main className="min-h-screen p-8 max-w-[560px] mx-auto">
        <AccountBar />
        <p className="text-sand">Этот аккаунт не является участником ни одной группы.</p>
      </main>
    );
  }

  const [cycle] = await db
    .select()
    .from(cycles)
    .where(and(eq(cycles.groupId, membership.groupId), eq(cycles.status, "active")))
    .limit(1);
  if (!cycle) {
    return (
      <main className="min-h-screen p-8 max-w-[560px] mx-auto">
        <AccountBar />
        <p className="text-sand">Цикл ещё не назначен.</p>
      </main>
    );
  }

  const [enrollment] = await db
    .select({ id: cycleEnrollments.id })
    .from(cycleEnrollments)
    .where(and(eq(cycleEnrollments.cycleId, cycle.id), eq(cycleEnrollments.groupMembershipId, membership.membershipId)))
    .limit(1);
  if (!enrollment) {
    return (
      <main className="min-h-screen p-8 max-w-[560px] mx-auto">
        <AccountBar />
        <p className="text-sand">Цикл ещё не назначен.</p>
      </main>
    );
  }

  await requireParticipantEnrollment(actor!, enrollment.id);

  const [history, goalRows, commitmentRows] = await Promise.all([
    getSubmissionHistoryForEnrollment(cycle.id, enrollment.id),
    db.select().from(goals).where(eq(goals.enrollmentId, enrollment.id)),
    getCommitmentsForEnrollment(enrollment.id),
  ]);

  return (
    <main className="min-h-screen p-6 sm:p-8 max-w-[640px] mx-auto pb-16">
      <AccountBar />
      <a href="/cycle" className="text-xs text-mute underline">
        ← Мой цикл
      </a>
      <h1 className="font-serif text-h3 mt-2 mb-8">Мой прогресс</h1>

      <section className="mb-10">
        <h2 className="text-xs uppercase tracking-wide text-mute mb-3">Анкеты</h2>
        <ul className="flex flex-col gap-2">
          {history.map((h) => {
            const isViewable = h.submissionStatus === "submitted";
            const stateLabel = h.submissionStatus ? FORM_STATE_LABEL[h.submissionStatus] ?? h.submissionStatus : "не начато";
            return (
              <li
                key={h.assignmentId}
                className="rounded border border-line bg-anthracite px-4 py-3 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm text-sand">
                    {h.formName}
                    {h.meetingNumber ? ` · встреча ${h.meetingNumber}` : ""}
                  </p>
                  <p className="text-xs text-mute">
                    {stateLabel}
                    {h.submittedAt ? ` · ${formatShortDate(h.submittedAt, cycle.timezone)}` : ""}
                  </p>
                </div>
                {isViewable ? (
                  <a href={`/cycle/progress/${h.assignmentId}`} className="text-xs text-brass underline whitespace-nowrap">
                    Смотреть ответы
                  </a>
                ) : h.submissionStatus === "draft" || h.submissionStatus === "reopened" ? (
                  <a href={`/cycle/forms/${h.assignmentId}`} className="text-xs text-mute underline whitespace-nowrap">
                    Продолжить
                  </a>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mb-10">
        <h2 className="text-xs uppercase tracking-wide text-mute mb-3">Цели</h2>
        {goalRows.length === 0 ? (
          <p className="text-sand text-sm">Пока не поставлены.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {goalRows.map((g) => (
              <li key={g.id} className="rounded border border-line bg-anthracite px-4 py-3">
                <p className="text-[11px] uppercase tracking-wide text-mute mb-1">
                  {g.kind === "primary" ? "Главная цель" : "Второстепенная цель"}
                </p>
                <p className="text-sand text-sm">{g.text}</p>
                {g.successCriteria && <p className="text-xs text-mute mt-1">Критерий: {g.successCriteria}</p>}
                {g.targetDate && (
                  <p className="text-xs text-mute">До {formatShortDate(new Date(g.targetDate), cycle.timezone)}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="text-xs uppercase tracking-wide text-mute mb-3">
          Обещания {commitmentRows.length > 0 && `(${commitmentRows.length})`}
        </h2>
        {commitmentRows.length === 0 ? (
          <p className="text-sand text-sm">Пока нет зафиксированных обещаний.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {commitmentRows.map((c) => (
              <li key={c.id} className="rounded border border-line bg-anthracite px-4 py-3 text-sm">
                <span className="text-sand">{c.action}</span>
                <span className="block text-xs text-mute mt-1">
                  Встреча {c.meetingNumber}
                  {c.dueOn && ` · до ${formatShortDate(new Date(c.dueOn), cycle.timezone)}`}
                  {` · ${COMMITMENT_STATUS_LABELS[c.status] ?? c.status}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

export const dynamic = "force-dynamic";
