import { LogoMark, Orbit } from "../../_components/BrandMark";
import { ForgotPasswordForm } from "./ForgotPasswordForm";

export default function ForgotPasswordPage() {
  return (
    <main className="relative min-h-screen flex items-center justify-center overflow-hidden px-6 py-16">
      <Orbit size={620} rings={3} opacity={0.09} className="pointer-events-none absolute -right-56 -top-40 hidden sm:block" />
      <div className="relative w-full max-w-[420px] step-enter">
        <div className="mb-12 flex items-center gap-3"><LogoMark size={34} /><span className="font-mono text-[11px] uppercase tracking-[0.28em] text-paper">The Board</span></div>
        <h1 className="font-serif text-h2">Восстановление пароля</h1>
        <p className="mb-8 mt-3 text-sm leading-relaxed text-mute">Введите номер аккаунта. Мы сразу откроем Telegram для безопасного подтверждения.</p>
        <ForgotPasswordForm />
      </div>
    </main>
  );
}
