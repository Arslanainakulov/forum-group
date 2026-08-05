import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getCurrentActor } from "../../server/auth/current-actor";
import { getActorRoles, requireAdminOrg } from "../../server/auth/authorize";
import { db } from "../../server/db/client";
import { groups } from "../../server/db/schema";
import { AccountBar } from "../_components/AccountBar";
import { CreateGroupForm } from "./CreateGroupForm";

export default async function AdminPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const roles = await getActorRoles(actor!);
  const org = roles.adminOrganizations[0];

  if (!org) {
    return (
      <main className="min-h-screen p-8 max-w-[560px] mx-auto">
        <AccountBar />
        <p className="text-sand">Этот аккаунт не является администратором ни одной организации.</p>
      </main>
    );
  }

  await requireAdminOrg(actor!, org.organizationId);

  const orgGroups = await db.select().from(groups).where(eq(groups.organizationId, org.organizationId));

  return (
    <main className="min-h-screen p-8 max-w-[560px] mx-auto">
      <AccountBar />
      <p className="font-mono text-[11px] tracking-[0.28em] uppercase text-sand mb-4">
        Админка
      </p>
      <h1 className="font-serif text-h3 mb-6">Группы организации</h1>
      <ul className="flex flex-col gap-2">
        {orgGroups.map((g) => (
          <li key={g.id}>
            <a href={`/admin/groups/${g.id}`} className="text-sand text-sm underline">
              №{g.number} — {g.name} ({g.status})
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-6">
        <a href="/admin/export" className="text-xs text-mute underline">
          Экспорт данных цикла
        </a>
      </p>
      <CreateGroupForm />
    </main>
  );
}

export const dynamic = "force-dynamic";
