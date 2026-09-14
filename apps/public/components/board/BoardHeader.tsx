import { LogoMark } from "../LogoMark";
import { CTAButton } from "../CTAButton";
import { CABINET_URL, NAV } from "./constants";

export function BoardHeader() {
  return (
    <header className="fixed top-0 inset-x-0 z-40 backdrop-blur bg-ink/80 border-b border-line/40">
      <div className="mx-auto max-w-[1280px] px-6 py-3 md:px-12 sm:h-20 sm:py-0 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-5">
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

        <nav className="hidden xl:flex items-center gap-6">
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

        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:shrink-0">
          <CTAButton href={CABINET_URL} external variant="ghost" size="compact" className="w-full sm:min-w-[138px]">
            Личный кабинет
          </CTAButton>
          <CTAButton href="#apply" place="header" size="compact" className="w-full sm:min-w-[138px]">
            Пройти отбор
          </CTAButton>
        </div>
      </div>
    </header>
  );
}
