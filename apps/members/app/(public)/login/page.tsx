import { loginAction } from "../../../server/auth/actions";
import { LogoMark, Orbit } from "../../_components/BrandMark";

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

        <form action={loginAction}>
          {hasError && (
            <p className="text-sm text-bordeaux mb-4">
              Неверный номер телефона или пароль.
            </p>
          )}
          <label htmlFor="phone" className="block font-mono text-[11px] tracking-[0.14em] uppercase text-mute mb-2">
            Номер телефона
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            required
            autoFocus
            defaultValue={phone}
            placeholder="+7 701 000 00 00"
            className="w-full mb-5 px-4 py-3 rounded-lg bg-anthracite border border-line text-paper text-base transition-colors focus:outline-none focus:border-brass focus:ring-1 focus:ring-brass/40"
          />
          <label htmlFor="password" className="block font-mono text-[11px] tracking-[0.14em] uppercase text-mute mb-2">
            Пароль
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            placeholder="Пароль"
            className="w-full mb-8 px-4 py-3 rounded-lg bg-anthracite border border-line text-paper text-base transition-colors focus:outline-none focus:border-brass focus:ring-1 focus:ring-brass/40"
          />
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-brass text-ink text-[15px] font-medium tracking-wide transition-colors hover:bg-[#caa162]"
          >
            Войти <span aria-hidden>→</span>
          </button>
        </form>

        <p className="mt-8 font-mono text-[11px] leading-relaxed tracking-[0.02em] text-mute">
          Вход только по приглашению. Номер телефона и первый пароль выдаёт администратор.
        </p>
      </div>
    </main>
  );
}
