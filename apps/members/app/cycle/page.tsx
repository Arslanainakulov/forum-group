import { redirect } from "next/navigation";
import { eq, and, isNull, or } from "drizzle-orm";
import { getCurrentActor } from "../../server/auth/current-actor";
import { getActorRoles, requireParticipantEnrollment } from "../../server/auth/authorize";
import { db } from "../../server/db/client";
import {
  cycleEnrollments,
  cycles,
  groups,
  meetings,
  goals,
  paymentRecords,
  documents,
  formAssignments,
  formAssignmentOverrides,
  formVersions,
  formTemplates,
  formSubmissions,
} from "../../server/db/schema";
import { resolveNextAction } from "../../server/next-action/resolve";
import { classifyAssignmentStatus, type AssignmentStatus } from "../../server/next-action/status";
import { formatMeetingDateTime, formatShortDate } from "../../server/format/date";
import {
  ASSIGNMENT_STATUS_LABELS as STATUS_LABELS,
  PAYMENT_STATUS_LABELS as PAYMENT_LABELS,
  COMMITMENT_STATUS_LABELS,
} from "../../server/format/labels";
import { getCommitmentsForEnrollment } from "../../server/domain/queries";
import { isGoalReviewPending } from "../../server/goals/queries";
import { AccountBar } from "../_components/AccountBar";
import { Orbit } from "../_components/BrandMark";
import { GoalActions } from "./GoalActions";

export default async function CyclePage({ searchParams }: { searchParams: { group?: string } }) {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");
  if (actor.mustChangePassword) {
    const next = searchParams.group ? `/cycle?group=${searchParams.group}` : "/cycle";
    redirect(`/account/change-password?next=${encodeURIComponent(next)}`);
  }

  const roles = await getActorRoles(actor!);
  const membership =
    roles.participantGroups.find((candidate) => candidate.groupId === searchParams.group) ?? roles.participantGroups[0];

  if (!membership) {
    return (
      <main className="min-h-screen p-8 max-w-[560px] mx-auto">
        <AccountBar actor={actor} roles={roles} />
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
        <AccountBar actor={actor} roles={roles} />
        <p className="text-sand">Цикл ещё не назначен.</p>
      </main>
    );
  }

  const [enrollment] = await db
    .select({ id: cycleEnrollments.id })
    .from(cycleEnrollments)
    .where(
      and(
        eq(cycleEnrollments.cycleId, cycle.id),
        eq(cycleEnrollments.groupMembershipId, membership.membershipId)
      )
    )
    .limit(1);

  if (!enrollment) {
    return (
      <main className="min-h-screen p-8 max-w-[560px] mx-auto">
        <AccountBar actor={actor} roles={roles} />
        <p className="text-sand">Цикл ещё не назначен.</p>
      </main>
    );
  }

  // The load-bearing authorization check — everything above just locates the id,
  // this re-derives that the actor actually owns it.
  await requireParticipantEnrollment(actor!, enrollment.id);

  const now = new Date();

  // None of these depend on each other's results — only on membership.groupId/cycle.id/
  // enrollment.id, all already known at this point — so they're one round trip instead of ten
  // sequential ones. Confirmed live (2026-08-06) that this mattered: the DB is in Singapore, the
  // app's functions run in a different region, and every sequential await here was real,
  // measured latency, not a rounding error.
  const [
    [group],
    meetingRows,
    nextAction,
    [primaryGoal],
    [payment],
    documentRows,
    commitmentRows,
    assignmentRows,
    submissionRows,
    overrideRows,
  ] = await Promise.all([
    db.select().from(groups).where(eq(groups.id, membership.groupId)).limit(1),
    db.select().from(meetings).where(eq(meetings.cycleId, cycle.id)).orderBy(meetings.number),
    resolveNextAction(enrollment.id, now),
    db
      .select()
      .from(goals)
      .where(and(eq(goals.enrollmentId, enrollment.id), eq(goals.kind, "primary")))
      .limit(1),
    db.select().from(paymentRecords).where(eq(paymentRecords.enrollmentId, enrollment.id)).orderBy(paymentRecords.createdAt).limit(1),
    db
      .select()
      .from(documents)
      .where(and(eq(documents.cycleId, cycle.id), or(isNull(documents.enrollmentId), eq(documents.enrollmentId, enrollment.id)))),
    getCommitmentsForEnrollment(enrollment.id),
    db
      .select({
        meetingId: formAssignments.meetingId,
        assignmentId: formAssignments.id,
        openAt: formAssignments.openAt,
        closeAt: formAssignments.closeAt,
        formType: formTemplates.type,
      })
      .from(formAssignments)
      .innerJoin(formVersions, eq(formAssignments.versionId, formVersions.id))
      .innerJoin(formTemplates, eq(formVersions.templateId, formTemplates.id))
      .where(and(eq(formAssignments.cycleId, cycle.id))),
    db
      .select({ assignmentId: formSubmissions.assignmentId, status: formSubmissions.status })
      .from(formSubmissions)
      .where(eq(formSubmissions.enrollmentId, enrollment.id)),
    db
      .select({ assignmentId: formAssignmentOverrides.assignmentId, forceAvailable: formAssignmentOverrides.forceAvailable })
      .from(formAssignmentOverrides)
      .where(eq(formAssignmentOverrides.enrollmentId, enrollment.id)),
  ]);

  const nextMeeting = meetingRows.find((m) => m.status !== "cancelled" && m.scheduledAt.getTime() >= now.getTime());
  const currentMeetingNumber = nextMeeting?.number ?? meetingRows[meetingRows.length - 1]?.number ?? 1;
  const submissionByAssignment = new Map(submissionRows.map((s) => [s.assignmentId, s.status]));
  const overrideByAssignment = new Map(overrideRows.map((o) => [o.assignmentId, o.forceAvailable]));

  // Goal-change feature: reuses assignmentRows/submissionByAssignment already fetched above
  // instead of a second query — the "goals" assignment is already in that list (it's cycle-
  // level, so it never appears in assignmentsByMeeting below, but it's still a row in
  // assignmentRows). Only the pending-review check is a genuinely new read, and only runs at
  // all when there's a goal to have a pending request about.
  const goalsAssignment = assignmentRows.find((a) => a.formType === "goals");
  const goalsSubmissionStatus = goalsAssignment ? submissionByAssignment.get(goalsAssignment.assignmentId) : null;
  const reopenedFormUrl = goalsAssignment && goalsSubmissionStatus === "reopened" ? `/cycle/forms/${goalsAssignment.assignmentId}` : null;
  const goalReviewPending = primaryGoal ? await isGoalReviewPending(primaryGoal.id) : false;

  const assignmentsByMeeting = new Map<string, { assignmentId: string; formType: string; status: AssignmentStatus }[]>();
  for (const a of assignmentRows) {
    if (!a.meetingId) continue;
    const submissionStatus = (submissionByAssignment.get(a.assignmentId) ?? null) as
      | "draft"
      | "submitted"
      | "reopened"
      | null;
    const status = classifyAssignmentStatus({
      openAt: a.openAt,
      closeAt: a.closeAt,
      submissionStatus,
      now,
      override: overrideByAssignment.get(a.assignmentId),
    });
    const list = assignmentsByMeeting.get(a.meetingId) ?? [];
    list.push({ assignmentId: a.assignmentId, formType: a.formType, status });
    assignmentsByMeeting.set(a.meetingId, list);
  }

  return (
    <main className="relative min-h-screen p-6 sm:p-8 max-w-[640px] mx-auto pb-20 overflow-hidden">
      <Orbit
        size={560}
        rings={2}
        opacity={0.08}
        className="pointer-events-none absolute -right-48 -top-32 hidden sm:block"
      />

      <div className="relative step-enter">
        <AccountBar actor={actor} roles={roles} />
        <div className="flex items-center justify-between mb-3">
          <p className="font-mono text-[11px] tracking-[0.28em] uppercase text-sand">
            {group?.name}
          </p>
          <a href="/cycle/progress" className="font-mono text-[11px] tracking-[0.1em] uppercase text-mute hover:text-sand transition-colors">
            Мой прогресс →
          </a>
        </div>

        <div className="flex items-end gap-4 mb-8">
          <p className="font-serif text-[56px] leading-none text-paper">
            {String(currentMeetingNumber).padStart(2, "0")}
          </p>
          <div className="pb-1">
            <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-mute">
              из {meetingRows.length} встреч
            </p>
            <p className="font-serif text-lg text-sand">Мой цикл</p>
          </div>
        </div>

        {/* Next action — the one thing the participant should do */}
        <section className="mb-6 relative rounded-xl border border-line bg-anthracite p-5 sm:p-6 overflow-hidden">
          <span className="absolute left-0 top-0 bottom-0 w-[3px] bg-brass" aria-hidden />
          <h2 className="font-mono text-[11px] tracking-[0.14em] uppercase text-mute mb-3">
            Следующее действие
          </h2>
          {nextAction.kind === "form" && (
            <>
              <p className="font-serif text-2xl mb-1" style={{ textWrap: "balance" }}>{nextAction.title}</p>
              <p className="text-sm text-sand mb-4">
                {STATUS_LABELS[nextAction.status]}
                {nextAction.deadline && ` · до ${formatShortDate(nextAction.deadline, cycle.timezone)}`}
              </p>
              <a
                href={`/cycle/forms/${nextAction.assignmentId}`}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brass text-ink text-sm font-medium tracking-wide transition-colors hover:bg-[#caa162]"
              >
                {nextAction.status === "draft" ? "Продолжить" : "Начать"} <span aria-hidden>→</span>
              </a>
            </>
          )}
          {nextAction.kind === "meeting" && (
            <>
              <p className="font-serif text-2xl mb-1">Встреча {nextAction.number}</p>
              <p className="text-sm text-sand">
                {formatMeetingDateTime(nextAction.scheduledAt, cycle.timezone)}
              </p>
            </>
          )}
          {nextAction.kind === "none" && <p className="text-sand text-sm">Сейчас действий нет.</p>}
        </section>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
          <section className="rounded-xl border border-line bg-anthracite p-4">
            <h2 className="font-mono text-[11px] tracking-[0.14em] uppercase text-mute mb-2">Следующая встреча</h2>
            {nextMeeting ? (
              <p className="text-sand text-sm leading-relaxed">
                Встреча {nextMeeting.number} · {formatMeetingDateTime(nextMeeting.scheduledAt, cycle.timezone)}
                {nextMeeting.topic ? ` · ${nextMeeting.topic}` : ""}
              </p>
            ) : (
              <p className="text-sand text-sm">Цикл завершён.</p>
            )}
          </section>

          <section className="rounded-xl border border-line bg-anthracite p-4">
            <h2 className="font-mono text-[11px] tracking-[0.14em] uppercase text-mute mb-2">Оплата</h2>
            <p className="text-sand text-sm">
              {payment ? `${PAYMENT_LABELS[payment.status] ?? payment.status} · ${payment.amount} ${payment.currency}` : "Нет данных"}
            </p>
          </section>
        </div>

        <section className="mb-6 rounded-xl border border-line bg-anthracite p-4">
          <h2 className="font-mono text-[11px] tracking-[0.14em] uppercase text-mute mb-2">Главная цель</h2>
          <p className="text-sand text-sm leading-relaxed">{primaryGoal ? primaryGoal.text : "Пока не поставлена"}</p>
          {primaryGoal && (
            <GoalActions
              enrollmentId={enrollment.id}
              goal={{ text: primaryGoal.text, targetDate: primaryGoal.targetDate, successCriteria: primaryGoal.successCriteria }}
              reopenedFormUrl={reopenedFormUrl}
              initialPending={goalReviewPending}
            />
          )}
        </section>

        <section className="mb-6 rounded-xl border border-line bg-anthracite p-4">
          <h2 className="font-mono text-[11px] tracking-[0.14em] uppercase text-mute mb-2">
            Документы {documentRows.length > 0 && `(${documentRows.length})`}
          </h2>
          {documentRows.length === 0 ? (
            <p className="text-sand text-sm">Пока нет доступных документов.</p>
          ) : (
            <ul className="text-sand text-sm flex flex-col gap-1">
              {documentRows.map((d) => (
                <li key={d.id}>
                  <a className="underline hover:text-paper transition-colors" href={d.url} target="_blank" rel="noopener noreferrer">
                    {d.title}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mb-8 rounded-xl border border-line bg-anthracite p-4">
          <h2 className="font-mono text-[11px] tracking-[0.14em] uppercase text-mute mb-3">
            Обещания {commitmentRows.length > 0 && `(${commitmentRows.length})`}
          </h2>
          {commitmentRows.length === 0 ? (
            <p className="text-sand text-sm">Пока нет зафиксированных обещаний.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {commitmentRows.map((c) => (
                <li key={c.id} className="text-sm">
                  <span className="text-sand">{c.action}</span>
                  <span className="block text-xs text-mute mt-0.5">
                    Встреча {c.meetingNumber}
                    {c.dueOn && ` · до ${formatShortDate(new Date(c.dueOn), cycle.timezone)}`}
                    {` · ${COMMITMENT_STATUS_LABELS[c.status] ?? c.status}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="font-mono text-[11px] tracking-[0.14em] uppercase text-mute mb-3">Маршрут</h2>
          <ol className="relative">
            <span className="absolute left-[5px] top-2 bottom-2 w-px bg-line" aria-hidden />
            {meetingRows.map((m) => {
              const isPast = m.scheduledAt.getTime() < now.getTime();
              const isNext = nextMeeting?.id === m.id;
              // Same "only show open quizzes" rule as /cycle/progress's Анкеты list — an
              // "unavailable" badge next to a future meeting date is redundant noise, not
              // useful roadmap context; the date and topic alone already convey "not yet".
              const forms = (assignmentsByMeeting.get(m.id) ?? []).filter((f) => f.status !== "unavailable");
              return (
                <li key={m.id} className="relative pl-6 py-3">
                  <span
                    className={`absolute left-0 top-[18px] size-[11px] rounded-full border-2 ${
                      isNext ? "bg-brass border-brass" : isPast ? "bg-line border-line" : "bg-ink border-line"
                    }`}
                    aria-hidden
                  />
                  <span className={isPast ? "text-mute text-sm" : "text-paper text-sm"}>
                    Встреча {m.number} · {formatShortDate(m.scheduledAt, cycle.timezone)}
                  </span>
                  {forms.length > 0 && (
                    <span className="block text-xs text-mute mt-0.5 flex flex-wrap gap-x-2">
                      {forms.map((f) =>
                        f.status === "available" || f.status === "draft" ? (
                          <a key={f.assignmentId} href={`/cycle/forms/${f.assignmentId}`} className="text-brass underline">
                            {STATUS_LABELS[f.status]}
                          </a>
                        ) : (
                          <span key={f.assignmentId}>{STATUS_LABELS[f.status]}</span>
                        )
                      )}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </main>
  );
}

export const dynamic = "force-dynamic";
