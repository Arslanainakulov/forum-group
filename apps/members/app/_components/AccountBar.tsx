import { redirect } from "next/navigation";
import type { Actor } from "../../server/auth/session";
import type { getActorRoles } from "../../server/auth/authorize";
import { logoutAction } from "../../server/auth/actions";
import { LogoMark } from "./BrandMark";

type Roles = Awaited<ReturnType<typeof getActorRoles>>;

// Every authenticated page renders this. Facilitator/admin previously had no link back to
// /account (the only page with a logout form) — a real dead end reported as "I cannot log
// out from facilitator and admin". Each page now carries its own way out.
//
// Takes actor/roles as props rather than fetching them itself — every caller already fetches
// its own copy (for its own auth gate / own logic), so a self-fetching AccountBar meant every
// protected page paid for the actor+roles lookup twice. With the DB in Tencent Singapore and
// the app running in Vercel iad1, that's ~2 extra cross-region round trips on every single
// page load for no reason. No behavior change — same redirects, same data, just fetched once.
export function AccountBar({ actor, roles }: { actor: Actor; roles: Roles }) {
  // An admin-issued password must be changed before anything else is usable. This component
  // renders on every protected route, so gating here enforces it everywhere at once.
  if (actor.mustChangePassword) redirect("/account/change-password");
  // Same reasoning: full name/company confirmation + terms acceptance happens once, right
  // after the forced password change, before anything else is reachable.
  if (!actor.termsAcceptedAt) redirect("/onboarding");

  const links: { href: string; label: string }[] = [];
  if (roles.participantGroups.length > 0) links.push({ href: "/cycle", label: "Мой цикл" });
  if (roles.facilitatorGroups.length > 0) links.push({ href: "/facilitator", label: "Ведущий" });
  if (roles.adminOrganizations.length > 0) {
    links.push({ href: "/admin", label: "Админка" });
    links.push({ href: "/admin/contracts", label: "Договоры" });
  }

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
