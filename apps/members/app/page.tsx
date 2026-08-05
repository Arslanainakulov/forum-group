export default function HomePage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-8">
      <div className="max-w-[520px] text-center">
        <p className="font-mono text-[11px] tracking-[0.28em] uppercase text-sand mb-4">
          Forum Group OS · P0
        </p>
        <h1 className="font-serif text-h2 mb-4">Мой цикл</h1>
        <p className="text-sand mb-6">
          Домен и данные (Slice A) готовы. Вход и роли (Slice B) подключены. «Мой цикл» и
          анкеты — в следующих срезах (Slice C–D).
        </p>
        <a href="/login" className="inline-block px-4 py-2 rounded bg-brass text-ink font-medium">
          Войти
        </a>
      </div>
    </main>
  );
}
