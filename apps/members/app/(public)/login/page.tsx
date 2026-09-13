import { LogoMark, Orbit } from "../../_components/BrandMark";
import { LoginForm } from "./LoginForm";

export default function LoginPage({
  searchParams,
}: {
  searchParams: { error?: string; phone?: string };
}) {
  const hasError = searchParams.error === "invalid";
  const phone = searchParams.phone ?? "";

  return (
    <main className="relative min-h-screen flex items-center justify-center overflow-hidden px-6 py-16">
      <Orbit
        size={720}
        rings={3}
        opacity={0.1}
        className="pointer-events-none absolute -right-56 -top-40 hidden sm:block"
      />
      <Orbit
        size={420}
        rings={2}
        opacity={0.08}
        className="pointer-events-none absolute -left-40 -bottom-24 hidden sm:block"
      />

      <div className="relative w-full max-w-[380px] step-enter">
        <div className="flex items-center gap-3 mb-12">
          <LogoMark size={34} />
          <span className="flex flex-col leading-none">
            <span className="font-mono text-[11px] tracking-[0.28em] uppercase text-paper">
              Forum Group
            </span>
            <span className="mt-1.5 font-mono text-[9px] tracking-[0.22em] uppercase text-mute">
              Личный кабинет
            </span>
          </span>
        </div>

        <h1 className="font-serif text-h2 mb-8">Вход</h1>

        <LoginForm initialPhone={phone} hasError={hasError} />

        <p className="mt-8 font-mono text-[11px] leading-relaxed tracking-[0.02em] text-mute">
          Вход только по приглашению. Номер телефона и первый пароль выдаёт администратор.
        </p>
      </div>
    </main>
  );
}
