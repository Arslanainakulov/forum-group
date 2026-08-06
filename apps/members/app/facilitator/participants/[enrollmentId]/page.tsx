import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getCurrentActor } from "../../../../server/auth/current-actor";
import { requireManagedEnrollment, getSubmissionsForEnrollment } from "../../../../server/facilitator/queries";
import { getCommitmentsForEnrollment, getPaymentsForEnrollment, getDocumentsForCycle } from "../../../../server/domain/queries";
import { db } from "../../../../server/db/client";
import { goals, cycles } from "../../../../server/db/schema";
import { PAYMENT_STATUS_LABELS, COMMITMENT_STATUS_LABELS } from "../../../../server/format/labels";
import { formatShortDate } from "../../../../server/format/date";
import { ForbiddenError } from "../../../../server/auth/errors";
import { AccountBar } from "../../../_components/AccountBar";

export default async function ParticipantCardPage({ params }: { params: { enrollmentId: string } }) {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  let managed;
  try {
    managed = await requireManagedEnrollment(actor!, params.enrollmentId);
  } catch (err) {
    if (err instanceof ForbiddenError) {
      return (
        <main className="min-h-screen p-8 max-w-[560px] mx-auto">
          <AccountBar />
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
      <AccountBar />
      <a href="/facilitator" className="text-xs text-mute underline">
        ← Кабинет ведущего
      </a>
      <h1 className="font-serif text-h3 mt-2 mb-1">{managed.fullName}</h1>
      <p className="text-xs text-mute mb-6">
        {managed.email} · {managed.accessStatus === "active" ? "активен" : "деактивирован"}
      </p>

      <section className="mb-6">
        <h2 className="text-xs uppercase tracking-wide text-mute mb-2">Главная цель</h2>
        <p className="text-sand text-sm">{goal ? goal.text : "Пока не поставлена"}</p>
      </section>

      <section className="mb-6">
        <h2 className="text-xs uppercase tracking-wide text-mute mb-2">
          Обещания {commitments.length > 0 && `(${commitments.length})`}
        </h2>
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
      </section>

      <section className="mb-6">
        <h2 className="text-xs uppercase tracking-wide text-mute mb-2">Оплаты</h2>
        {payments.length === 0 ? (
          <p className="text-sand text-sm">Нет данных.</p>
        ) : (
          <ul className="text-sand text-sm">
            {payments.map((p) => (
              <li key={p.id}>
                {PAYMENT_STATUS_LABELS[p.status] ?? p.status} · {p.amount} {p.currency}
                {p.purpose && ` · ${p.purpose}`}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mb-6">
        <h2 className="text-xs uppercase tracking-wide text-mute mb-2">Документы</h2>
        {docs.length === 0 ? (
          <p className="text-sand text-sm">Нет.</p>
        ) : (
          <ul className="text-sand text-sm">
            {docs.map((d) => (
              <li key={d.id}>
                <a className="underline" href={d.url} target="_blank" rel="noopener noreferrer">
                  {d.title}
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="text-xs uppercase tracking-wide text-mute mb-2">Анкеты</h2>
        {submissions.length === 0 ? (
          <p className="text-sand text-sm">Пока ничего не отправлено.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {submissions.map((s) => (
              <li key={s.submissionId} className="text-sm">
                {s.status === "submitted" ? (
                  <a
                    className="text-sand underline"
                    href={`/facilitator/participants/${managed.enrollmentId}/submissions/${s.submissionId}`}
                  >
                    {s.formName}
                  </a>
                ) : (
                  <span className="text-sand">{s.formName}</span>
                )}
                <span className="block text-xs text-mute">
                  {s.status === "submitted" ? "отправлено" : "черновик"}
                  {s.submittedAt && ` · ${formatShortDate(s.submittedAt, cycle?.timezone ?? "Asia/Almaty")}`}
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
