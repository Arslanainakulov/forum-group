import { redirect } from "next/navigation";
import { CheckCircle, Clock, WarningCircle, MinusCircle } from "@phosphor-icons/react/dist/ssr";
import { getCurrentActor } from "../../server/auth/current-actor";
import { getActorRoles, requireFacilitatorGroup } from "../../server/auth/authorize";
import {
  getActiveCycleForGroup,
  getRosterForGroup,
  getNextMeetingForCycle,
  getGroupById,
  type RosterEntry,
} from "../../server/facilitator/queries";
import { resolveNextAction, type NextAction } from "../../server/next-action/resolve";
import { PAYMENT_STATUS_LABELS } from "../../server/format/labels";
import { formatMeetingDateTime } from "../../server/format/date";
import { AccountBar } from "../_components/AccountBar";
import { StatusPill, assignmentTone, paymentTone, type Tone } from "../_components/ui/StatusPill";
import { EmptyState } from "../_components/ui/EmptyState";

type RosterRow = RosterEntry & { nextAction: NextAction | null };

// Lower number = needs the facilitator's attention sooner. This is the whole point of
// redesigning this screen: before, the roster was in whatever order the DB happened to
// return it, so a facilitator checking in daily had to read every card to find out who's
// overdue. Deactivated participants sink to the bottom regardless of form status — nothing
// to act on there.
function priority(p: RosterRow): number {
  if (p.accessStatus !== "active") return 100;
  if (p.nextAction?.kind === "form") {
    if (p.nextAction.status === "overdue") return 0;
    if (p.nextAction.status === "draft") return 1;
    return 2; // available
  }
  if (p.nextAction?.kind === "meeting") return 3;
  return 4;
}

function ActionIcon({ tone }: { tone: Tone }) {
  const size = 12;
  switch (tone) {
    case "positive":
      return <CheckCircle size={size} weight="bold" />;
    case "warning":
      return <WarningCircle size={size} weight="bold" />;
    case "neutral":
      return <Clock size={size} weight="bold" />;
    case "muted":
      return <MinusCircle size={size} weight="bold" />;
  }
}

export default async function FacilitatorPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const roles = await getActorRoles(actor!);
  const firstGroup = roles.facilitatorGroups[0];

  if (!firstGroup) {
    return (
      <main className="min-h-screen p-8 max-w-[560px] mx-auto">
        <AccountBar actor={actor!} roles={roles} />
        <p className="text-sand">Этот аккаунт не назначен ведущим ни одной группы.</p>
      </main>
    );
  }

  // Re-derive access server-side even though we just read it from getActorRoles above —
  // this is the same guard every facilitator-facing server action must call.
  await requireFacilitatorGroup(actor!, firstGroup.groupId);

  const [group, cycle] = await Promise.all([
    getGroupById(firstGroup.groupId),
    getActiveCycleForGroup(firstGroup.groupId),
  ]);
  const [roster, nextMeeting] = await Promise.all([
    getRosterForGroup(firstGroup.groupId, cycle?.id ?? null),
    cycle ? getNextMeetingForCycle(cycle.id) : Promise.resolve(null),
  ]);

  const rosterWithAction: RosterRow[] = await Promise.all(
    roster.map(async (r) => ({
      ...r,
      nextAction: r.enrollmentId ? await resolveNextAction(r.enrollmentId) : null,
    }))
  );
  rosterWithAction.sort((a, b) => priority(a) - priority(b));
  const needsAttention = rosterWithAction.filter((p) => priority(p) <= 1).length;

  return (
    <main className="min-h-screen p-6 sm:p-8 max-w-[720px] mx-auto pb-16">
      <div className="step-enter">
        <AccountBar actor={actor!} roles={roles} />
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
        {rosterWithAction.length > 0 && (
          <p className="text-xs text-mute mt-1">
            {rosterWithAction.length} участников
            {needsAttention > 0 && <span className="text-[#e0a08f]"> · {needsAttention} требуют внимания</span>}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-3">
          {rosterWithAction.length === 0 && <EmptyState title="В этой группе пока нет участников." />}
          {rosterWithAction.map((p) => {
            const inactive = p.accessStatus !== "active";
            const actionTone: Tone = p.nextAction?.kind === "form" ? assignmentTone(p.nextAction.status) : "muted";
            return (
              <a
                key={p.membershipId}
                href={p.enrollmentId ? `/facilitator/participants/${p.enrollmentId}` : "#"}
                className={`flex items-center gap-4 rounded-xl border border-line bg-anthracite p-4 transition-colors active:scale-[0.99] ${
                  inactive ? "opacity-60" : "hover:border-brass/40"
                }`}
              >
                <span className="flex-none w-9 h-9 rounded-full bg-ink border border-line flex items-center justify-center font-serif text-sm text-sand">
                  {p.fullName.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="font-serif text-base truncate">{p.fullName}</span>
                    {inactive && <StatusPill tone="warning">деактивирован</StatusPill>}
                  </div>
                  <p className="text-xs text-mute truncate">{p.email}</p>
                </div>
                <div className="flex-none flex flex-col items-end gap-1.5">
                  <StatusPill tone={actionTone}>
                    <ActionIcon tone={actionTone} />
                    {p.nextAction?.kind === "form" ? p.nextAction.title : p.nextAction?.kind === "meeting" ? "Встреча" : "Нет анкеты"}
                  </StatusPill>
                  <div className="flex items-center gap-1.5">
                    <StatusPill tone={p.paymentStatus ? paymentTone(p.paymentStatus) : "muted"}>
                      {p.paymentStatus ? PAYMENT_STATUS_LABELS[p.paymentStatus] ?? p.paymentStatus : "оплата: нет данных"}
                    </StatusPill>
                    <span className="text-[11px] text-mute">{p.lastLoginAt ? "входил(а)" : "не входил(а)"}</span>
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </main>
  );
}

export const dynamic = "force-dynamic";
