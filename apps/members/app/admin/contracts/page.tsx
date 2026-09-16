import { redirect } from "next/navigation";
import { desc, eq, inArray } from "drizzle-orm";
import { getCurrentActor } from "../../../server/auth/current-actor";
import { getActorRoles, requireAdminOrg } from "../../../server/auth/authorize";
import { db } from "../../../server/db/client";
import { contracts, contractEvents, contractSignatures, contractTemplates, groups } from "../../../server/db/schema";
import {
  CONTRACT_EVENT_LABELS,
  CONTRACT_STATUS_LABELS,
  CONTRACT_TYPE_LABELS,
  effectiveStatus,
  formatContractAmount,
} from "../../../server/contracts/core";
import { AccountBar } from "../../_components/AccountBar";
import { CreateForm, SendButton, TemplateForm } from "./Forms";
import { CreateGroupForm } from "../CreateGroupForm";
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: { org?: string; group?: string; created?: string } }) {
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
  const groupRows = await db.select().from(groups).where(eq(groups.organizationId, org.organizationId)).orderBy(groups.number);
  const templateRows = await db
    .select({
      type: contractTemplates.type,
      version: contractTemplates.version,
      name: contractTemplates.name,
    })
    .from(contractTemplates)
    .where(eq(contractTemplates.organizationId, org.organizationId))
    .orderBy(desc(contractTemplates.version));
  const latestTemplates = templateRows.filter(
    (template, index) => templateRows.findIndex((candidate) => candidate.type === template.type) === index,
  );
  const selectedGroup = groupRows.find((group) => group.id === searchParams.group) ?? groupRows[0];
  const ids = rows.map((r) => r.id);
  const createdContract = rows.find((row) => row.id === searchParams.created && row.groupId === selectedGroup?.id);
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
      <TemplateForm organizationId={org.organizationId} templates={latestTemplates} />
      <nav className="flex flex-wrap gap-2" aria-label="Группы">
        {groupRows.map((group) => (
          <a
            key={group.id}
            href={`?org=${org.organizationId}&group=${group.id}`}
            className={`rounded-full border px-4 py-2 ${selectedGroup?.id === group.id ? "border-brass text-brass" : "border-line text-mute"}`}
          >
            Группа №{group.number}
          </a>
        ))}
      </nav>
      <CreateGroupForm organizationId={org.organizationId} />
      {createdContract && (
        <p role="status" className="rounded-xl border border-brass px-4 py-3 text-brass">
          Договор №{createdContract.content.number} создан и находится в списке ниже. Проверьте его и получите ссылку для подписания.
        </p>
      )}
      {!selectedGroup ? <p>Сначала создайте группу.</p> : <CreateForm organizationId={org.organizationId} group={selectedGroup} />}
      {selectedGroup && <h2 className="text-2xl">Договоры группы №{selectedGroup.number}</h2>}
      {rows.filter((row) => row.groupId === selectedGroup?.id).length === 0 && <p>В этой группе пока нет договоров.</p>}
      {rows.filter((row) => row.groupId === selectedGroup?.id).map((r) => (
        <article key={r.id} className="border border-line p-5 rounded-xl space-y-2">
          <h2><a className="underline" href={`/admin/contracts/${r.id}?org=${org.organizationId}`}>{r.content.number} · {r.content.title}</a></h2>
          <p>{CONTRACT_TYPE_LABELS[r.content.type] ?? "Договор"}</p>
          <p>
            {r.content.clientName} · ИИН/БИН {r.content.iin} · {r.content.phone} · {formatContractAmount(r.content.amount)} ₸
          </p>
          <p>Группа №{r.content.groupNumber} — {r.content.groupName}</p>
          <p>
            Статус: <strong>{CONTRACT_STATUS_LABELS[effectiveStatus(r.status, r.expiresAt)] ?? "Неизвестный статус"}</strong>
          </p>
          <SendButton id={r.id} status={r.status} />
          <details>
            <summary>Журнал действий</summary>
            {events
              .filter((e) => e.contractId === r.id)
              .map((e) => (
                <p key={e.id}>
                  {e.createdAt.toLocaleString("ru-KZ", { timeZone: "Asia/Almaty" })} — {CONTRACT_EVENT_LABELS[e.action] ?? "Неизвестное действие"}
                </p>
              ))}
          </details>
          {signatures
            .filter((s) => s.contractId === r.id)
            .map((s) => (
              <details key={s.id}>
                <summary>Данные подтверждения</summary>
                <dl className="grid gap-1 pt-2 text-xs">
                  <div>ФИО: {String(s.evidence.fullName ?? "—")}</div>
                  <div>Телефон: {String(s.evidence.phone ?? "—")}</div>
                  <div>ИИН/БИН: {String(s.evidence.iin ?? "—")}</div>
                  <div>Группа: №{String(s.evidence.groupNumber ?? "—")}</div>
                  <div>Дата и время: {String(s.evidence.signedAt ?? "—")}</div>
                  <div>Статус: {CONTRACT_STATUS_LABELS[String(s.evidence.status)] ?? "Подписан"}</div>
                  <div>
                    Способ: {s.evidence.method === "telegram_otp" ? "Код в Telegram" : "Тестовый код из серверного журнала"}
                  </div>
                  <div className="break-all">Хеш документа: {String(s.evidence.documentHash ?? "—")}</div>
                  <div className="break-all">IP-адрес: {String(s.evidence.ip ?? "—")}</div>
                  <div className="break-all">Браузер: {String(s.evidence.userAgent ?? "—")}</div>
                </dl>
              </details>
            ))}
        </article>
      ))}
    </main>
  );
}
