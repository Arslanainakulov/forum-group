import { redirect } from "next/navigation";
import { desc, eq, inArray } from "drizzle-orm";
import { getCurrentActor } from "../../../server/auth/current-actor";
import { getActorRoles, requireAdminOrg } from "../../../server/auth/authorize";
import { db } from "../../../server/db/client";
import { contracts, contractEvents, contractSignatures } from "../../../server/db/schema";
import { effectiveStatus } from "../../../server/contracts/core";
import { AccountBar } from "../../_components/AccountBar";
import { CreateForm, SendButton } from "./Forms";
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: { org?: string } }) {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");
  const roles = await getActorRoles(actor);
  const org =
    roles.adminOrganizations.find((o) => o.organizationId === searchParams.org) ?? roles.adminOrganizations[0];
  if (!org) return <main>Нет доступа</main>;
  await requireAdminOrg(actor, org.organizationId);
  const rows = await db
    .select()
    .from(contracts)
    .where(eq(contracts.organizationId, org.organizationId))
    .orderBy(desc(contracts.createdAt));
  const ids = rows.map((r) => r.id);
  const events = ids.length
    ? await db
        .select()
        .from(contractEvents)
        .where(inArray(contractEvents.contractId, ids))
        .orderBy(desc(contractEvents.createdAt))
    : [];
  const signatures = ids.length
    ? await db.select().from(contractSignatures).where(inArray(contractSignatures.contractId, ids))
    : [];
  return (
    <main className="max-w-3xl mx-auto p-6 space-y-6">
      <AccountBar actor={actor} roles={roles} />
      <h1 className="text-3xl">Договоры</h1>
      <nav className="flex gap-3">
        {roles.adminOrganizations.map((o) => (
          <a className="underline" key={o.organizationId} href={`?org=${o.organizationId}`}>
            {o.organizationName}
          </a>
        ))}
      </nav>
      <CreateForm organizationId={org.organizationId} />
      {rows.map((r) => (
        <article key={r.id} className="border border-line p-5 rounded-xl space-y-2">
          <h2>
            {r.content.number} · {r.content.title}
          </h2>
          <p>
            {r.content.clientName} · {r.content.phone} · {r.content.amount} ₸
          </p>
          <p>
            Статус: <strong>{effectiveStatus(r.status, r.expiresAt)}</strong>
          </p>
          <SendButton id={r.id} status={r.status} />
          <details>
            <summary>Журнал действий</summary>
            {events
              .filter((e) => e.contractId === r.id)
              .map((e) => (
                <p key={e.id}>
                  {e.createdAt.toISOString()} — {e.action}
                </p>
              ))}
          </details>
          {signatures
            .filter((s) => s.contractId === r.id)
            .map((s) => (
              <details key={s.id}>
                <summary>Подтверждение (development OTP)</summary>
                <pre className="whitespace-pre-wrap break-all text-xs">{JSON.stringify(s.evidence, null, 2)}</pre>
              </details>
            ))}
        </article>
      ))}
    </main>
  );
}
