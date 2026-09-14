import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { UsersThree } from "@phosphor-icons/react/dist/ssr";
import { getCurrentActor } from "../../server/auth/current-actor";
import { getActorRoles, requireAdminOrg } from "../../server/auth/authorize";
import { db } from "../../server/db/client";
import { groups } from "../../server/db/schema";
import { getGroupsSummaryForOrg } from "../../server/admin/queries";
import { AccountBar } from "../_components/AccountBar";
import { CreateGroupForm } from "./CreateGroupForm";
import { Card } from "../_components/ui/Card";
import { StatusPill } from "../_components/ui/StatusPill";
import { EmptyState } from "../_components/ui/EmptyState";

const GROUP_STATUS_LABELS: Record<string, string> = {
  draft: "черновик",
  active: "активна",
  archived: "архив",
};

export default async function AdminPage({ searchParams }: { searchParams: { org?: string } }) {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const roles = await getActorRoles(actor!);

  // Admin access is organization-wide, and most admins belong to exactly one — [0] is the
  // right default. An admin of more than one (e.g. a private, fully isolated org set up
  // alongside a shared one) can switch via ?org=, but only to an org they actually admin —
  // never trust the query param past that set, and requireAdminOrg below re-checks anyway.
  const org =
    (searchParams.org ? roles.adminOrganizations.find((o) => o.organizationId === searchParams.org) : undefined) ??
    roles.adminOrganizations[0];

  if (!org) {
    return (
      <main className="min-h-screen p-8 max-w-[560px] mx-auto">
        <AccountBar actor={actor!} roles={roles} />
        <p className="text-sand">Этот аккаунт не является администратором ни одной организации.</p>
      </main>
    );
  }

  await requireAdminOrg(actor!, org.organizationId);

  const orgGroups = await db.select().from(groups).where(eq(groups.organizationId, org.organizationId));
  const summary = await getGroupsSummaryForOrg(orgGroups.map((g) => g.id));

  return (
    <main className="min-h-screen p-6 sm:p-8 max-w-[640px] mx-auto pb-16">
      <div className="step-enter">
        <AccountBar actor={actor!} roles={roles} />
        <p className="font-mono text-[11px] tracking-[0.28em] uppercase text-sand mb-1">Админка</p>
        <div className="flex items-center justify-between gap-3 mb-6">
          <h1 className="font-serif text-h3">Группы организации</h1>
          {roles.adminOrganizations.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {roles.adminOrganizations.map((o) => (
                <a
                  key={o.organizationId}
                  href={`/admin?org=${o.organizationId}`}
                  className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                    o.organizationId === org.organizationId
                      ? "border-brass/50 text-paper bg-brass/10"
                      : "border-line text-mute hover:text-sand"
                  }`}
                >
                  {o.organizationName}
                </a>
              ))}
            </div>
          )}
        </div>

        {orgGroups.length === 0 && <EmptyState title="В этой организации пока нет групп." />}

        <div className="flex flex-col gap-3">
          {orgGroups.map((g) => {
            const s = summary.get(g.id);
            return (
              <a key={g.id} href={`/admin/groups/${g.id}`}>
                <Card padding="sm" className="hover:border-brass/40 transition-colors active:scale-[0.99]">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-mute mb-0.5">№{g.number}</p>
                      <p className="font-serif text-base truncate">{g.name}</p>
                    </div>
                    <StatusPill tone={g.status === "active" ? "positive" : g.status === "archived" ? "muted" : "neutral"}>
                      {GROUP_STATUS_LABELS[g.status] ?? g.status}
                    </StatusPill>
                  </div>
                  <div className="flex items-center gap-4 mt-3 text-xs text-sand">
                    <span className="flex items-center gap-1.5">
                      <UsersThree size={13} className="text-mute" />
                      {s?.participantCount ?? 0} участников
                    </span>
                    <span className="text-mute">{s?.activeCycle ? `Цикл №${s.activeCycle.number}` : "цикл не назначен"}</span>
                  </div>
                </Card>
              </a>
            );
          })}
        </div>

        <p className="mt-6 flex flex-wrap gap-x-4 gap-y-1">
          <a href="/admin/export" className="text-xs text-mute underline hover:text-sand transition-colors">
            Экспорт данных цикла
          </a>
          <a href="/admin/feedback" className="text-xs text-mute underline hover:text-sand transition-colors">
            Анонимная обратная связь
          </a>
        </p>
        <a href="/admin/contracts" className="underline">Договоры</a>
        <CreateGroupForm organizationId={org.organizationId} />
      </div>
    </main>
  );
}

export const dynamic = "force-dynamic";
