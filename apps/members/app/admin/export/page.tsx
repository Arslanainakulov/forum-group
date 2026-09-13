import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getCurrentActor } from "../../../server/auth/current-actor";
import { getActorRoles, requireAdminOrg } from "../../../server/auth/authorize";
import { db } from "../../../server/db/client";
import { cycles, groups } from "../../../server/db/schema";
import { AccountBar } from "../../_components/AccountBar";

export default async function ExportPage({ searchParams }: { searchParams: { org?: string } }) {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const roles = await getActorRoles(actor!);
  // Same org-selection rule as /admin — see the comment there.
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

  const orgCycles = await db
    .select({ cycleId: cycles.id, number: cycles.number, status: cycles.status, groupName: groups.name, groupNumber: groups.number })
    .from(cycles)
    .innerJoin(groups, eq(cycles.groupId, groups.id))
    .where(eq(groups.organizationId, org.organizationId));

  return (
    <main className="min-h-screen p-6 sm:p-8 max-w-[560px] mx-auto">
      <div className="step-enter">
        <AccountBar actor={actor!} roles={roles} />
        <a href="/admin" className="text-xs text-mute underline hover:text-sand transition-colors">
          ← Админка
        </a>
        <h1 className="font-serif text-h3 mt-2 mb-6">Экспорт данных цикла</h1>
        <ul className="flex flex-col gap-2">
          {orgCycles.map((c) => (
            <li key={c.cycleId}>
              <a href={`/admin/export/${c.cycleId}`} className="text-sand text-sm underline hover:text-paper transition-colors">
                {c.groupName} · цикл №{c.number} ({c.status}) — скачать JSON
              </a>
            </li>
          ))}
        </ul>
        <p className="text-xs text-mute mt-6">
          Экспорт включает участников, цели, обещания, статусы оплат и статусы отправленных
          анкет. Не включает содержимое отдельных ответов, пароли, токены или другие секреты.
        </p>
      </div>
    </main>
  );
}

export const dynamic = "force-dynamic";
