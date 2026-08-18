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

export default async function AdminPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const roles = await getActorRoles(actor!);
  const org = roles.adminOrganizations[0];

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
        <h1 className="font-serif text-h3 mb-6">Группы организации</h1>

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
        <CreateGroupForm />
      </div>
    </main>
  );
}

export const dynamic = "force-dynamic";
