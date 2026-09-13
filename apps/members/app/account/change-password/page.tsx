import { redirect } from "next/navigation";
import { getCurrentActor } from "../../../server/auth/current-actor";
import { changePasswordAction, logoutAction } from "../../../server/auth/actions";
import { LogoMark, Orbit } from "../../_components/BrandMark";

const ERROR_MESSAGES: Record<string, string> = {
  too_short: "Пароль должен быть не короче 8 символов.",
  mismatch: "Пароли не совпадают.",
};

export default async function ChangePasswordPage({
  searchParams,
}: {
  searchParams: { error?: string; next?: string };
}) {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const errorMessage = searchParams.error ? ERROR_MESSAGES[searchParams.error] : null;

  return (
    <main className="relative min-h-screen flex items-center justify-center overflow-hidden px-6 py-16">
      <Orbit
        size={620}
        rings={2}
        opacity={0.1}
        className="pointer-events-none absolute -right-48 -bottom-32 hidden sm:block"
      />

      <div className="relative w-full max-w-[380px] step-enter">
        <div className="flex items-center gap-3 mb-10">
          <LogoMark size={34} />
          <span className="font-mono text-[11px] tracking-[0.28em] uppercase text-paper">
            Forum Group
          </span>
        </div>

        <h1 className="font-serif text-h2 mb-2">Смена пароля</h1>
        <p className="text-sm text-sand mb-8">
          {actor.mustChangePassword
            ? "Это первый вход в личный кабинет. Задайте свой постоянный пароль."
            : "Задайте новый пароль для входа."}
        </p>

        <form action={changePasswordAction}>
          <input type="hidden" name="next" value={searchParams.next ?? ""} />
          {errorMessage && <p className="text-sm text-bordeaux mb-4">{errorMessage}</p>}
          <label htmlFor="newPassword" className="block font-mono text-[11px] tracking-[0.14em] uppercase text-mute mb-2">
            Новый пароль
          </label>
          <input
            id="newPassword"
            name="newPassword"
            type="password"
            required
            minLength={8}
            autoFocus
            placeholder="Не короче 8 символов"
            className="w-full mb-5 px-4 py-3 rounded-lg bg-anthracite border border-line text-paper text-base transition-colors focus:outline-none focus:border-brass focus:ring-1 focus:ring-brass/40"
          />
          <label htmlFor="confirmPassword" className="block font-mono text-[11px] tracking-[0.14em] uppercase text-mute mb-2">
            Повторите пароль
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            required
            minLength={8}
            className="w-full mb-8 px-4 py-3 rounded-lg bg-anthracite border border-line text-paper text-base transition-colors focus:outline-none focus:border-brass focus:ring-1 focus:ring-brass/40"
          />
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-brass text-ink text-[15px] font-medium tracking-wide transition-colors hover:bg-[#caa162]"
          >
            Сохранить пароль
          </button>
        </form>

        <form action={logoutAction} className="mt-6">
          <button type="submit" className="text-xs text-mute hover:text-sand transition-colors">
            Выйти
          </button>
        </form>
      </div>
    </main>
  );
}
