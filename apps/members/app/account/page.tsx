import { redirect } from "next/navigation";
import { getCurrentActor } from "../../server/auth/current-actor";
import { getActorRoles } from "../../server/auth/authorize";
import { EditProfileForm } from "./EditProfileForm";
import { AccountBar } from "../_components/AccountBar";
import { Card, CardLabel } from "../_components/ui/Card";
import { Button } from "../_components/ui/Button";
import { EmptyState } from "../_components/ui/EmptyState";

export default async function AccountPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");
  if (actor.mustChangePassword) redirect("/account/change-password");
  if (!actor.termsAcceptedAt) redirect("/onboarding");

  const roles = await getActorRoles(actor);
  const hasAnyRole =
    roles.participantGroups.length > 0 || roles.facilitatorGroups.length > 0 || roles.adminOrganizations.length > 0;

  return (
    <main className="min-h-screen p-6 sm:p-8 max-w-[640px] mx-auto pb-16">
      <div className="step-enter">
        <AccountBar actor={actor} roles={roles} />

        <h1 className="font-serif text-h3 mb-1">{actor.fullName}</h1>
        <p className="text-sand text-sm mb-8">{actor.phone ?? actor.email}</p>

        <Card padding="sm" className="mb-4">
          <CardLabel>Роли этого аккаунта</CardLabel>
          {hasAnyRole ? (
            <ul className="flex flex-col gap-2 text-sm">
              {roles.participantGroups.map((g) => (
                <li key={g.groupId} className="flex items-center justify-between">
                  <span className="text-sand">Участник · Группа №{g.groupNumber}</span>
                  <a className="text-brass underline" href="/cycle">
                    Мой цикл →
                  </a>
                </li>
              ))}
              {roles.facilitatorGroups.map((g) => (
                <li key={g.groupId} className="flex items-center justify-between">
                  <span className="text-sand">Ведущий · Группа №{g.groupNumber}</span>
                  <a className="text-brass underline" href="/facilitator">
                    Кабинет ведущего →
                  </a>
                </li>
              ))}
              {roles.adminOrganizations.length > 0 && (
                <li className="flex items-center justify-between">
                  <span className="text-sand">Администратор</span>
                  <a className="text-brass underline" href="/admin">
                    Админка →
                  </a>
                </li>
              )}
            </ul>
          ) : (
            <EmptyState title="У этого аккаунта пока нет ролей — обратись к администратору." />
          )}
        </Card>

        <Card padding="sm" className="mb-4">
          <CardLabel>Мои данные</CardLabel>
          <EditProfileForm initialFullName={actor.fullName} initialCompany={actor.company ?? ""} />
        </Card>

        <Button href="/account/change-password" variant="outline" size="sm">
          Сменить пароль
        </Button>
      </div>
    </main>
  );
}
