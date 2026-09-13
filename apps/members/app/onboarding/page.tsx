import { redirect } from "next/navigation";
import { getCurrentActor } from "../../server/auth/current-actor";
import { OnboardingForm } from "./OnboardingForm";
import { LogoMark, Orbit } from "../_components/BrandMark";

export default async function OnboardingPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");
  if (actor.mustChangePassword) redirect("/account/change-password");
  if (actor.termsAcceptedAt) redirect("/account"); // already done — nothing to do here

  return (
    <main className="relative min-h-screen flex items-center justify-center overflow-hidden px-6 py-16">
      <Orbit size={620} rings={2} opacity={0.1} className="pointer-events-none absolute -right-48 -bottom-32 hidden sm:block" />

      <div className="relative w-full max-w-[420px] step-enter">
        <div className="flex items-center gap-3 mb-10">
          <LogoMark size={34} />
          <span className="font-mono text-[11px] tracking-[0.28em] uppercase text-paper">Forum Group</span>
        </div>

        <h1 className="font-serif text-h2 mb-2">Заполни данные</h1>
        <p className="text-sm text-sand mb-8">
          Последний шаг перед началом — подтверди имя, укажи компанию и прими условия
          использования. Это можно будет изменить позже в «Аккаунт».
        </p>

        <OnboardingForm initialFullName={actor.fullName} initialCompany={actor.company ?? ""} />
      </div>
    </main>
  );
}
