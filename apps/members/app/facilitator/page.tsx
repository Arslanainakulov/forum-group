import { redirect } from "next/navigation";
import { getCurrentActor } from "../../server/auth/current-actor";
import { getActorRoles, requireFacilitatorGroup } from "../../server/auth/authorize";
import {
  getActiveCycleForGroup,
  getRosterForGroup,
  getNextMeetingForCycle,
  getGroupById,
} from "../../server/facilitator/queries";
import { resolveNextAction } from "../../server/next-action/resolve";
import { ASSIGNMENT_STATUS_LABELS, PAYMENT_STATUS_LABELS } from "../../server/format/labels";
import { formatMeetingDateTime } from "../../server/format/date";
import { AccountBar } from "../_components/AccountBar";

export default async function FacilitatorPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const roles = await getActorRoles(actor!);
  const firstGroup = roles.facilitatorGroups[0];

  if (!firstGroup) {
    return (
      <main className="min-h-screen p-8 max-w-[560px] mx-auto">
        <AccountBar />
        <p className="text-sand">Этот аккаунт не назначен ведущим ни одной группы.</p>
      </main>
    );
  }

  // Re-derive access server-side even though we just read it from getActorRoles above —
  // this is the same guard every facilitator server action must call.
  await requireFacilitatorGroup(actor!, firstGroup.groupId);

  const [group, cycle] = await Promise.all([
    getGroupById(firstGroup.groupId),
    getActiveCycleForGroup(firstGroup.groupId),
  ]);
  const [roster, nextMeeting] = await Promise.all([
    getRosterForGroup(firstGroup.groupId, cycle?.id ?? null),
    cycle ? getNextMeetingForCycle(cycle.id) : Promise.resolve(null),
  ]);

  const rosterWithAction = await Promise.all(
    roster.map(async (r) => ({
      ...r,
      nextAction: r.enrollmentId ? await resolveNextAction(r.enrollmentId) : null,
    }))
  );

  return (
    <main className="min-h-screen p-6 sm:p-8 max-w-[720px] mx-auto pb-16">
      <AccountBar />
      <p className="font-mono text-[11px] tracking-[0.28em] uppercase text-sand mb-1">
        Кабинет ведущего
      </p>
      <h1 className="font-serif text-h3 mb-2">{group?.name}</h1>
      {cycle && (
        <p className="text-sand text-sm mb-1">
          Цикл №{cycle.number}
          {nextMeeting && ` · ближайшая встреча: ${formatMeetingDateTime(nextMeeting.scheduledAt, cycle.timezone)}`}
        </p>
      )}

      <div className="mt-6 flex flex-col gap-3">
        {rosterWithAction.map((p) => (
          <a
            key={p.membershipId}
            href={p.enrollmentId ? `/facilitator/participants/${p.enrollmentId}` : "#"}
            className="block rounded border border-line bg-anthracite p-4"
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-serif text-base">{p.fullName}</span>
              {p.accessStatus !== "active" && (
                <span className="text-xs text-bordeaux">деактивирован</span>
              )}
            </div>
            <p className="text-xs text-mute mb-2">{p.email}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-sand">
              <span>
                Вход: {p.lastLoginAt ? "выполнен" : "ещё не входил(а)"}
              </span>
              <span>
                Анкета:{" "}
                {p.nextAction?.kind === "form"
                  ? `${p.nextAction.title} — ${ASSIGNMENT_STATUS_LABELS[p.nextAction.status]}`
                  : "нет активной"}
              </span>
              <span>
                Оплата: {p.paymentStatus ? PAYMENT_STATUS_LABELS[p.paymentStatus] ?? p.paymentStatus : "нет данных"}
              </span>
            </div>
          </a>
        ))}
      </div>
    </main>
  );
}

export const dynamic = "force-dynamic";
