import { redirect, notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { getCurrentActor } from "../../../../server/auth/current-actor";
import { getActorRoles, requireAdminOrg } from "../../../../server/auth/authorize";
import { db } from "../../../../server/db/client";
import { contracts, contractEvents, contractSignatures } from "../../../../server/db/schema";
import {
  CONTRACT_EVENT_LABELS,
  CONTRACT_STATUS_LABELS,
  CONTRACT_TYPE_LABELS,
  effectiveStatus,
  formatContractAmount,
} from "../../../../server/contracts/core";
import { AccountBar } from "../../../_components/AccountBar";
import { SendButton } from "../Forms";

export const dynamic = "force-dynamic";

export default async function ContractPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { created?: string };
}) {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");
  const [contract] = await db.select().from(contracts).where(eq(contracts.id, params.id)).limit(1);
  if (!contract) notFound();
  await requireAdminOrg(actor, contract.organizationId);
  const roles = await getActorRoles(actor);
  const events = await db
    .select()
    .from(contractEvents)
    .where(eq(contractEvents.contractId, contract.id))
    .orderBy(desc(contractEvents.createdAt));
  const signatures = await db.select().from(contractSignatures).where(eq(contractSignatures.contractId, contract.id));
  const backUrl = `/admin/contracts?org=${contract.organizationId}&group=${contract.groupId}`;

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <AccountBar actor={actor} roles={roles} />
      <a className="inline-block underline" href={backUrl}>← Все договоры группы №{contract.content.groupNumber}</a>

      {searchParams.created === "1" && (
        <section role="status" className="rounded-2xl border border-brass bg-brass/10 p-5">
          <h1 className="text-2xl text-brass">Договор №{contract.content.number} создан</h1>
          <p className="mt-2 text-sand">Повторно нажимать ничего не нужно. Проверьте данные, затем зафиксируйте договор и получите ссылку для участника.</p>
        </section>
      )}

      <article className="space-y-4 rounded-2xl border border-line p-5">
        <div>
          <p className="text-sm text-sand">{CONTRACT_TYPE_LABELS[contract.content.type] ?? "Договор"}</p>
          <h1 className="text-3xl">Договор №{contract.content.number}</h1>
        </div>
        <dl className="grid gap-3 sm:grid-cols-2">
          <div><dt className="text-sm text-sand">Клиент</dt><dd>{contract.content.clientName}</dd></div>
          <div><dt className="text-sm text-sand">ИИН / БИН</dt><dd>{contract.content.iin}</dd></div>
          <div><dt className="text-sm text-sand">Телефон</dt><dd>{contract.content.phone}</dd></div>
          <div><dt className="text-sm text-sand">Сумма</dt><dd>{formatContractAmount(contract.content.amount)} ₸</dd></div>
          <div><dt className="text-sm text-sand">Группа</dt><dd>№{contract.content.groupNumber} — {contract.content.groupName}</dd></div>
          <div><dt className="text-sm text-sand">Статус</dt><dd><strong>{CONTRACT_STATUS_LABELS[effectiveStatus(contract.status, contract.expiresAt)] ?? "Неизвестный статус"}</strong></dd></div>
        </dl>

        {contract.status === "draft" && (
          <section className="rounded-xl bg-white/5 p-4">
            <h2 className="mb-2 text-xl">Получить ссылку для участника</h2>
            <p className="mb-4 text-sm text-sand">После этого версия договора будет зафиксирована и изменить её будет нельзя.</p>
            <SendButton id={contract.id} status={contract.status} prominent />
          </section>
        )}

        <details>
          <summary className="cursor-pointer">Журнал действий</summary>
          <div className="space-y-2 pt-3 text-sm">
            {events.map((event) => (
              <p key={event.id}>{event.createdAt.toLocaleString("ru-KZ", { timeZone: "Asia/Almaty" })} — {CONTRACT_EVENT_LABELS[event.action] ?? "Неизвестное действие"}</p>
            ))}
          </div>
        </details>

        {signatures.map((signature) => (
          <details key={signature.id}>
            <summary className="cursor-pointer">Данные подтверждения</summary>
            <dl className="grid gap-1 pt-3 text-sm">
              <div>ФИО: {String(signature.evidence.fullName ?? "—")}</div>
              <div>Телефон: {String(signature.evidence.phone ?? "—")}</div>
              <div>Время: {String(signature.evidence.signedAt ?? "—")}</div>
              <div className="break-all">Хеш документа: {String(signature.evidence.documentHash ?? "—")}</div>
            </dl>
          </details>
        ))}
      </article>
    </main>
  );
}
