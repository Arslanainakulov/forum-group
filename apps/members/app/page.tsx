import { LogoMark, Orbit } from "./_components/BrandMark";
import { Button } from "./_components/ui/Button";

// Not gated by middleware.ts (only /account, /facilitator, /admin, /cycle are) — anyone hitting
// the bare domain lands here, logged in or not. Used to show internal dev-progress notes
// ("Forum Group OS · P0", "Slice A/B/C-D") — real copy for a real visitor now.
export default function HomePage() {
  return (
    <main className="relative min-h-screen flex items-center justify-center overflow-hidden px-6 py-16">
      <Orbit size={680} rings={3} opacity={0.1} className="pointer-events-none absolute -right-52 -top-40 hidden sm:block" />
      <Orbit size={420} rings={2} opacity={0.08} className="pointer-events-none absolute -left-40 -bottom-24 hidden sm:block" />

      <div className="relative max-w-[480px] text-center step-enter">
        <div className="flex items-center justify-center gap-3 mb-8">
          <LogoMark size={34} />
          <span className="font-mono text-[11px] tracking-[0.28em] uppercase text-paper">Forum Group</span>
        </div>
        <h1 className="font-serif text-h2 mb-4">Личный кабинет</h1>
        <p className="text-sand mb-8 leading-relaxed">
          Здесь участники ведут свой цикл, ведущие видят группу, а администраторы управляют
          организацией.
        </p>
        <Button href="/login">Войти →</Button>
      </div>
    </main>
  );
}
