import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getCurrentActor } from "../../../../server/auth/current-actor";
import { getActorRoles } from "../../../../server/auth/authorize";
import { requireManagedEnrollment, getSubmissionsForEnrollment } from "../../../../server/facilitator/queries";
import { getCommitmentsForEnrollment, getPaymentsForEnrollment, getDocumentsForCycle } from "../../../../server/domain/queries";
import { db } from "../../../../server/db/client";
import { goals, cycles } from "../../../../server/db/schema";
import { PAYMENT_STATUS_LABELS, COMMITMENT_STATUS_LABELS } from "../../../../server/format/labels";
import { formatShortDate } from "../../../../server/format/date";
import { ForbiddenError } from "../../../../server/auth/errors";
import { AccountBar } from "../../../_components/AccountBar";
import { Card, CardLabel } from "../../../_components/ui/Card";
import { StatusPill } from "../../../_components/ui/StatusPill";

export default async function ParticipantCardPage({ params }: { params: { enrollmentId: string } }) {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");
  const roles = await getActorRoles(actor!);

  let managed;
  try {
    managed = await requireManagedEnrollment(actor!, params.enrollmentId);
  } catch (err) {
    if (err instanceof ForbiddenError) {
      return (
        <main className="min-h-screen p-8 max-w-[560px] mx-auto">
          <AccountBar actor={actor!} roles={roles} />
          <p className="text-sand">Участник не найден или не относится к вашей группе.</p>
        </main>
      );
    }
    throw err;
  }

  // cycle/goal/docs only need managed.cycleId/enrollmentId, already known (managed.cycleId is
  // the same id the old sequential `cycle` lookup below would have resolved to) — one round trip
  // instead of several sequential ones.
  const [[cycle], [goal], commitments, payments, docs, submissions] = await Promise.all([
    db.select().from(cycles).where(eq(cycles.id, managed.cycleId)).limit(1),
    db
      .select()
      .from(goals)
      .where(and(eq(goals.enrollmentId, managed.enrollmentId), eq(goals.kind, "primary")))
      .limit(1),
    getCommitmentsForEnrollment(managed.enrollmentId),
    getPaymentsForEnrollment(managed.enrollmentId),
    getDocumentsForCycle(managed.cycleId, managed.enrollmentId),
    getSubmissionsForEnrollment(managed.enrollmentId),
  ]);

  return (
    <main className="min-h-screen p-6 sm:p-8 max-w-[640px] mx-auto pb-16">
      <div className="step-enter">
        <AccountBar actor={actor!} roles={roles} />
        <a href="/facilitator" className="text-xs text-mute underline hover:text-sand transition-colors">
          ← Кабинет ведущего
        </a>
        <div className="flex items-center gap-2 mt-2 mb-6">
          <h1 className="font-serif text-h3">{managed.fullName}</h1>
          {managed.accessStatus !== "active" && <StatusPill tone="warning">деактивирован</StatusPill>}
        </div>
        <p className="text-xs text-mute -mt-5 mb-6">{managed.email}</p>

        <Card padding="sm" className="mb-3">
          <CardLabel>Главная цель</CardLabel>
          <p className="text-sand text-sm">{goal ? goal.text : "Пока не поставлена"}</p>
        </Card>

        <Card padding="sm" className="mb-3">
          <CardLabel>Обещания {commitments.length > 0 && `(${commitments.length})`}</CardLabel>
          {commitments.length === 0 ? (
            <p className="text-sand text-sm">Нет.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {commitments.map((c) => (
                <li key={c.id} className="text-sm">
                  <span className="text-sand">{c.action}</span>
                  <span className="block text-xs text-mute">
                    Встреча {c.meetingNumber}
                    {c.dueOn && ` · до ${formatShortDate(new Date(c.dueOn), cycle?.timezone ?? "Asia/Almaty")}`}
                    {` · ${COMMITMENT_STATUS_LABELS[c.status] ?? c.status}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card padding="sm" className="mb-3">
          <CardLabel>Оплаты</CardLabel>
          {payments.length === 0 ? (
            <p className="text-sand text-sm">Нет данных.</p>
          ) : (
            <ul className="text-sand text-sm flex flex-col gap-1">
              {payments.map((p) => (
                <li key={p.id}>
                  {PAYMENT_STATUS_LABELS[p.status] ?? p.status} · {p.amount} {p.currency}
                  {p.purpose && ` · ${p.purpose}`}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card padding="sm" className="mb-3">
          <CardLabel>Документы</CardLabel>
          {docs.length === 0 ? (
            <p className="text-sand text-sm">Нет.</p>
          ) : (
            <ul className="text-sand text-sm flex flex-col gap-1">
              {docs.map((d) => (
                <li key={d.id}>
                  <a className="underline hover:text-paper transition-colors" href={d.url} target="_blank" rel="noopener noreferrer">
                    {d.title}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card padding="sm">
          <CardLabel>Анкеты</CardLabel>
          {submissions.length === 0 ? (
            <p className="text-sand text-sm">Пока ничего не отправлено.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {submissions.map((s) => (
                <li key={s.submissionId} className="text-sm flex items-center justify-between">
                  <div>
                    {s.status === "submitted" ? (
                      <a
                        className="text-sand underline hover:text-paper transition-colors"
                        href={`/facilitator/participants/${managed.enrollmentId}/submissions/${s.submissionId}`}
                      >
                        {s.formName}
                      </a>
                    ) : (
                      <span className="text-sand">{s.formName}</span>
                    )}
                    <span className="block text-xs text-mute">
                      {s.submittedAt && `${formatShortDate(s.submittedAt, cycle?.timezone ?? "Asia/Almaty")}`}
                    </span>
                  </div>
                  <StatusPill tone={s.status === "submitted" ? "positive" : "neutral"}>
                    {s.status === "submitted" ? "отправлено" : "черновик"}
                  </StatusPill>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </main>
  );
}

export const dynamic = "force-dynamic";
