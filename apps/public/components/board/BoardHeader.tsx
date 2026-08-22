import { LogoMark } from "../LogoMark";
import { CTAButton } from "../CTAButton";
import { NAV } from "./constants";

export function BoardHeader() {
  return (
    <header className="fixed top-0 inset-x-0 z-40 backdrop-blur bg-ink/80 border-b border-line/40">
      <div className="mx-auto max-w-[1280px] px-6 md:px-12 h-20 flex items-center justify-between gap-6">
        <a href="#top" className="flex items-center gap-3 shrink-0">
          <LogoMark size={36} />
          <span className="flex flex-col leading-none">
            <span className="font-mono text-caption tracking-caption uppercase text-paper">
              Совет Директоров
            </span>
            <span className="mt-1.5 font-mono text-[9px] tracking-[0.25em] uppercase text-mute">
              Private Advisory Board
            </span>
          </span>
        </a>

        <nav className="hidden lg:flex items-center gap-9">
          {NAV.map((n) => (
            <a
              key={n.href}
              href={n.href}
              className="font-mono text-caption tracking-caption uppercase text-mute hover:text-paper transition"
            >
              {n.label}
            </a>
          ))}
        </nav>

        <CTAButton href="#apply">Пройти отбор</CTAButton>
      </div>
    </header>
  );
}
