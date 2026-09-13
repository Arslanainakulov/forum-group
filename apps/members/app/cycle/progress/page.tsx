import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getCurrentActor } from "../../../server/auth/current-actor";
import { getActorRoles, requireParticipantEnrollment } from "../../../server/auth/authorize";
import { db } from "../../../server/db/client";
import { goals, formAssignmentOverrides } from "../../../server/db/schema";
import {
  getSubmissionHistoryForEnrollment,
  getCommitmentsForEnrollment,
  getEnrollmentsForMembership,
} from "../../../server/domain/queries";
import { classifyAssignmentStatus } from "../../../server/next-action/status";
import { formatShortDate } from "../../../server/format/date";
import { COMMITMENT_STATUS_LABELS } from "../../../server/format/labels";
import { AccountBar } from "../../_components/AccountBar";

const FORM_STATE_LABEL: Record<string, string> = {
  submitted: "отправлено",
  draft: "черновик",
  reopened: "переоткрыто",
  unavailable: "ещё не открыто",
  available: "можно начать",
  overdue: "срок истёк",
};

const CYCLE_STATUS_LABEL: Record<string, string> = {
  active: "текущий",
  completed: "завершён",
  cancelled: "отменён",
  draft: "черновик",
};

async function CycleSection({
  enrollmentId,
  timezone,
  heading,
}: {
  enrollmentId: string;
  timezone: string;
  heading: string;
}) {
  const [goalRows, commitmentRows] = await Promise.all([
    db.select().from(goals).where(eq(goals.enrollmentId, enrollmentId)),
    getCommitmentsForEnrollment(enrollmentId),
  ]);
  return (
    <section className="mb-10">
      <h2 className="font-serif text-base mb-3">{heading}</h2>
      <div className="mb-4">
        <h3 className="text-xs uppercase tracking-wide text-mute mb-2">Цели</h3>
        {goalRows.length === 0 ? (
          <p className="text-sand text-sm">Пока не поставлены.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {goalRows.map((g) => (
              <li key={g.id} className="rounded border border-line bg-anthracite px-4 py-3">
                <p className="text-[11px] uppercase tracking-wide text-mute mb-1">
                  {g.kind === "primary" ? "Главная цель" : "Второстепенная цель"}
                </p>
                <p className="text-sand text-sm">{g.text}</p>
                {g.successCriteria && <p className="text-xs text-mute mt-1">Критерий: {g.successCriteria}</p>}
                {g.targetDate && (
                  <p className="text-xs text-mute">До {formatShortDate(new Date(g.targetDate), timezone)}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <h3 className="text-xs uppercase tracking-wide text-mute mb-2">
          Обещания {commitmentRows.length > 0 && `(${commitmentRows.length})`}
        </h3>
        {commitmentRows.length === 0 ? (
          <p className="text-sand text-sm">Пока нет зафиксированных обещаний.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {commitmentRows.map((c) => (
              <li key={c.id} className="rounded border border-line bg-anthracite px-4 py-3 text-sm">
                <span className="text-sand">{c.action}</span>
                <span className="block text-xs text-mute mt-1">
                  Встреча {c.meetingNumber}
                  {c.dueOn && ` · до ${formatShortDate(new Date(c.dueOn), timezone)}`}
                  {` · ${COMMITMENT_STATUS_LABELS[c.status] ?? c.status}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

async function FormsSection({
  cycleId,
  enrollmentId,
  timezone,
}: {
  cycleId: string;
  enrollmentId: string;
  timezone: string;
}) {
  const [history, overrideRows] = await Promise.all([
    getSubmissionHistoryForEnrollment(cycleId, enrollmentId),
    db
      .select({ assignmentId: formAssignmentOverrides.assignmentId, forceAvailable: formAssignmentOverrides.forceAvailable })
      .from(formAssignmentOverrides)
      .where(eq(formAssignmentOverrides.enrollmentId, enrollmentId)),
  ]);
  const overrideByAssignment = new Map(overrideRows.map((o) => [o.assignmentId, o.forceAvailable]));
  const now = new Date();

  // Explicit product requirement (2026-08-06): participants should only see quizzes that are
  // actually open, not the full list of everything scheduled across the cycle — a roster of
  // mostly "ещё не открыто" entries read as confusing/broken, not as a roadmap. "unavailable" is
  // the one status that means "admin hasn't opened this yet"; every other status (available,
  // draft, completed, overdue) reflects something the participant can act on or already did.
  const visibleHistory = history
    .map((h) => ({
      ...h,
      status: classifyAssignmentStatus({
        openAt: h.openAt,
        closeAt: h.closeAt,
        submissionStatus: h.submissionStatus as "draft" | "submitted" | "reopened" | null,
        now,
        override: overrideByAssignment.get(h.assignmentId),
      }),
    }))
    .filter((h) => h.status !== "unavailable");

  return (
    <section className="mb-6">
      <h3 className="text-xs uppercase tracking-wide text-mute mb-2">Анкеты</h3>
      {visibleHistory.length === 0 && <p className="text-sand text-sm">Пока нет открытых анкет.</p>}
      <ul className="flex flex-col gap-2">
        {visibleHistory.map((h) => {
          const status = h.status;
          const stateLabel = h.submissionStatus ? FORM_STATE_LABEL[h.submissionStatus] ?? h.submissionStatus : FORM_STATE_LABEL[status] ?? status;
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
                  {h.submittedAt ? ` · ${formatShortDate(h.submittedAt, timezone)}` : ""}
                </p>
              </div>
              {status === "completed" ? (
                <a href={`/cycle/progress/${h.assignmentId}`} className="text-xs text-brass underline whitespace-nowrap">
                  Смотреть ответы
                </a>
              ) : status === "draft" ? (
                <a href={`/cycle/forms/${h.assignmentId}`} className="text-xs text-mute underline whitespace-nowrap">
                  Продолжить
                </a>
              ) : status === "available" ? (
                <a href={`/cycle/forms/${h.assignmentId}`} className="text-xs text-brass underline whitespace-nowrap">
                  Начать
                </a>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default async function ProgressPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const roles = await getActorRoles(actor!);
  const membership = roles.participantGroups[0];
  if (!membership) {
    return (
      <main className="min-h-screen p-8 max-w-[560px] mx-auto">
        <AccountBar actor={actor!} roles={roles} />
        <p className="text-sand">Этот аккаунт не является участником ни одной группы.</p>
      </main>
    );
  }

  const enrollments = await getEnrollmentsForMembership(membership.membershipId);
  if (enrollments.length === 0) {
    return (
      <main className="min-h-screen p-8 max-w-[560px] mx-auto">
        <AccountBar actor={actor!} roles={roles} />
        <p className="text-sand">Цикл ещё не назначен.</p>
      </main>
    );
  }

  // Re-derives access for every enrollment shown, including past/completed cycles — never trust
  // that "belongs to this membership" alone is enough without the same authorization check used
  // everywhere else (deactivated accounts, cross-account ids, etc. all still get rejected here).
  // Run in parallel, not one-after-another — each check is independent, and Promise.all still
  // rejects (and this page still throws) the moment any single one fails, same as the loop did.
  await Promise.all(enrollments.map((e) => requireParticipantEnrollment(actor!, e.enrollmentId)));

  return (
    <main className="min-h-screen p-6 sm:p-8 max-w-[640px] mx-auto pb-16">
      <div className="step-enter">
        <AccountBar actor={actor!} roles={roles} />
        <a href="/cycle" className="text-xs text-mute underline hover:text-sand transition-colors">
          ← Мой цикл
        </a>
        <h1 className="font-serif text-h3 mt-2 mb-8">Мой прогресс</h1>

        {enrollments.map((e) => {
          const isActive = e.cycleStatus === "active";
          const heading = isActive
            ? `Текущий цикл №${e.cycleNumber}`
            : `Цикл №${e.cycleNumber} (${CYCLE_STATUS_LABEL[e.cycleStatus] ?? e.cycleStatus})`;
          return (
            <div key={e.enrollmentId}>
              {isActive && <FormsSection cycleId={e.cycleId} enrollmentId={e.enrollmentId} timezone={e.cycleTimezone} />}
              <CycleSection enrollmentId={e.enrollmentId} timezone={e.cycleTimezone} heading={heading} />
              {!isActive && (
                <FormsSection cycleId={e.cycleId} enrollmentId={e.enrollmentId} timezone={e.cycleTimezone} />
              )}
            </div>
          );
        })}
      </div>
    </main>
  );
}

export const dynamic = "force-dynamic";
