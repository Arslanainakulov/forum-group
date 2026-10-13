import Link from "next/link";
import { getPasswordResetStatus } from "../../../../server/auth/password-reset";
import { LogoMark } from "../../../_components/BrandMark";
import { ResetPasswordForm } from "./ResetPasswordForm";

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage({ params, searchParams }: { params: { token: string }; searchParams: { error?: string } }) {
  const valid = await getPasswordResetStatus(params.token);
  return (
    <main className="min-h-screen flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-[420px] step-enter">
        <div className="mb-12 flex items-center gap-3"><LogoMark size={34} /><span className="font-mono text-[11px] uppercase tracking-[0.28em] text-paper">The Board</span></div>
        <h1 className="font-serif text-h2 mb-4">Новый пароль</h1>
        {valid ? <><p className="mb-8 text-sm text-mute">Придумайте пароль длиной не менее 8 символов.</p><ResetPasswordForm token={params.token} error={searchParams.error} /></> : <div><p className="mb-6 leading-relaxed text-mute">Ссылка недействительна, уже использована или истекла.</p><Link href="/forgot-password" className="text-gold underline-offset-4 hover:underline">Получить новую ссылку</Link></div>}
      </div>
    </main>
  );
}
