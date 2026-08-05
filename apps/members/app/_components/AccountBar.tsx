import { redirect } from "next/navigation";
import { getCurrentActor } from "../../server/auth/current-actor";
import { getActorRoles } from "../../server/auth/authorize";
import { logoutAction } from "../../server/auth/actions";
import { LogoMark } from "./BrandMark";

// Every authenticated page renders this. Facilitator/admin previously had no link back to
// /account (the only page with a logout form) — a real dead end reported as "I cannot log
// out from facilitator and admin". Each page now carries its own way out.
export async function AccountBar() {
  const actor = await getCurrentActor();
  if (!actor) return null;

  // An admin-issued password must be changed before anything else is usable. This page
  // renders on every protected route, so gating here enforces it everywhere at once.
  if (actor.mustChangePassword) redirect("/account/change-password");
  // Same reasoning: full name/company confirmation + terms acceptance happens once, right
  // after the forced password change, before anything else is reachable.
  if (!actor.termsAcceptedAt) redirect("/onboarding");

  const roles = await getActorRoles(actor);

  const links: { href: string; label: string }[] = [];
  if (roles.participantGroups.length > 0) links.push({ href: "/cycle", label: "Мой цикл" });
  if (roles.facilitatorGroups.length > 0) links.push({ href: "/facilitator", label: "Ведущий" });
  if (roles.adminOrganizations.length > 0) links.push({ href: "/admin", label: "Админка" });

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-line">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        <LogoMark size={22} />
        <span className="text-sand">{actor.fullName}</span>
        {links.map((l) => (
          <a key={l.href} href={l.href} className="text-mute hover:text-sand transition-colors">
            {l.label}
          </a>
        ))}
        <a href="/account" className="text-mute hover:text-sand transition-colors">
          Аккаунт
        </a>
      </div>
      <form action={logoutAction}>
        <button
          type="submit"
          className="font-mono text-[11px] tracking-[0.1em] uppercase text-mute hover:text-bordeaux transition-colors"
        >
          Выйти
        </button>
      </form>
    </div>
  );
}
