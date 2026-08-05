import { redirect } from "next/navigation";
import { getCurrentActor } from "../../server/auth/current-actor";
import { getActorRoles } from "../../server/auth/authorize";
import { logoutAction } from "../../server/auth/actions";
import { EditProfileForm } from "./EditProfileForm";

export default async function AccountPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");
  if (actor.mustChangePassword) redirect("/account/change-password");
  if (!actor.termsAcceptedAt) redirect("/onboarding");

  const roles = await getActorRoles(actor);

  return (
    <main className="min-h-screen p-8 max-w-[560px] mx-auto">
      <p className="font-mono text-[11px] tracking-[0.28em] uppercase text-sand mb-4">
        Forum Group · Slice B
      </p>
      <h1 className="font-serif text-h3 mb-2">
        {actor!.fullName}{" "}
        <span className="text-sand text-base">({actor!.phone ?? actor!.email})</span>
      </h1>
      <p className="text-sand mb-6">
        Вход выполнен. Ниже — роли, доступные этому аккаунту (вычислены сервером из
        memberships, а не переданы клиентом).
      </p>

      <section className="mb-4">
        <h2 className="text-sm uppercase tracking-wide text-mute mb-2">Участник в группах</h2>
        {roles.participantGroups.length === 0 ? (
          <p className="text-sand text-sm">—</p>
        ) : (
          <ul className="text-sand text-sm">
            {roles.participantGroups.map((g) => (
              <li key={g.groupId}>
                Группа №{g.groupNumber} — <a className="underline" href="/cycle">Мой цикл</a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mb-4">
        <h2 className="text-sm uppercase tracking-wide text-mute mb-2">Ведущий в группах</h2>
        {roles.facilitatorGroups.length === 0 ? (
          <p className="text-sand text-sm">—</p>
        ) : (
          <ul className="text-sand text-sm">
            {roles.facilitatorGroups.map((g) => (
              <li key={g.groupId}>
                Группа №{g.groupNumber} — <a className="underline" href="/facilitator">Кабинет ведущего</a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mb-8">
        <h2 className="text-sm uppercase tracking-wide text-mute mb-2">Администратор</h2>
        {roles.adminOrganizations.length === 0 ? (
          <p className="text-sand text-sm">—</p>
        ) : (
          <a className="text-sand text-sm underline" href="/admin">
            Админка
          </a>
        )}
      </section>

      <section className="mb-8">
        <h2 className="text-sm uppercase tracking-wide text-mute mb-2">Мои данные</h2>
        <EditProfileForm initialFullName={actor.fullName} initialCompany={actor.company ?? ""} />
      </section>

      <div className="flex gap-3">
        <a
          href="/account/change-password"
          className="px-4 py-2 rounded border border-line text-sand text-sm"
        >
          Сменить пароль
        </a>
        <form action={logoutAction}>
          <button type="submit" className="px-4 py-2 rounded border border-line text-sand text-sm">
            Выйти
          </button>
        </form>
      </div>
    </main>
  );
}
