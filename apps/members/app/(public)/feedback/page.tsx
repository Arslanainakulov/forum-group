// Public, anonymous — deliberately outside middleware's protected matcher
// (/account, /facilitator, /admin, /cycle only, see middleware.ts), so no session is
// required to reach this page or submit the survey. getCurrentActor() below is used to
// *hard-gate* access: a logged-in visitor sees only the log-out screen, never the quiz
// underneath. A warning-only banner that still let them click through defeated the point —
// it makes "log out first" optional in practice, and nothing stops someone from ignoring it
// and submitting anyway. Gating the render is what actually keeps the data anonymous rather
// than just labeled as such.
import { getCurrentActor } from "../../../server/auth/current-actor";
import { logOutAndReturnToFeedbackAction } from "../../../server/feedback/actions";
import { LogoMark, Orbit } from "../../_components/BrandMark";
import { FeedbackApp } from "./FeedbackApp";

export default async function FeedbackPage() {
  const actor = await getCurrentActor();

  return (
    <main className="relative min-h-screen flex items-start sm:items-center justify-center overflow-hidden px-6 py-16">
      <Orbit size={720} rings={3} opacity={0.1} className="pointer-events-none absolute -right-56 -top-40 hidden sm:block" />
      <Orbit size={420} rings={2} opacity={0.08} className="pointer-events-none absolute -left-40 -bottom-24 hidden sm:block" />

      <div className="relative w-full max-w-[560px]">
        <div className="flex items-center gap-3 mb-10">
          <LogoMark size={30} />
          <span className="font-mono text-[11px] tracking-[0.28em] uppercase text-paper">Forum Group</span>
        </div>

        {actor ? (
          <div className="step-enter rounded-lg border border-brass/40 bg-brass/10 px-5 py-6 flex flex-col items-start gap-4">
            <p className="text-sm text-sand leading-relaxed">
              Похоже, ты вошёл как <strong className="text-paper">{actor.fullName}</strong>. Эта анкета анонимная —
              чтобы ответ точно не был связан с твоим аккаунтом, сначала выйди из него.
            </p>
            <form action={logOutAndReturnToFeedbackAction}>
              <button
                type="submit"
                className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-brass text-ink text-sm font-medium tracking-wide transition-colors hover:bg-[#caa162]"
              >
                Выйти и продолжить
              </button>
            </form>
          </div>
        ) : (
          <FeedbackApp />
        )}
      </div>
    </main>
  );
}

export const dynamic = "force-dynamic";
