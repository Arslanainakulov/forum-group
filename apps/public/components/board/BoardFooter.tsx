import { LogoMark } from "../LogoMark";
import { CABINET_URL, WA_APPLY } from "./constants";
import { TrackedInstagramLink } from "./TrackedInstagramLink";

export function BoardFooter() {
  return (
    <footer className="border-t border-line/60 py-16">
      <div className="mx-auto max-w-[1240px] px-6 md:px-12 grid grid-cols-1 md:grid-cols-3 gap-10 md:items-start">
        <div>
          <div className="flex items-center gap-3">
            <LogoMark size={30} />
            <span className="flex flex-col leading-none">
              <span className="font-mono text-caption tracking-caption uppercase text-paper">
                Совет Директоров
              </span>
              <span className="mt-1.5 font-mono text-[9px] tracking-[0.25em] uppercase text-mute">
                Private Advisory Board
              </span>
            </span>
          </div>
          <p className="mt-6 font-mono text-caption tracking-caption uppercase text-mute">
            By Arslan Ainakulov · Астана · 2026
          </p>
        </div>

        <div className="flex flex-col gap-3 font-mono text-caption tracking-caption uppercase text-mute">
          <a href={CABINET_URL} target="_blank" rel="noopener noreferrer" className="hover:text-paper transition-colors">
            Личный кабинет
          </a>
          <a
            href={WA_APPLY}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-paper transition-colors"
          >
            WhatsApp — заявка
          </a>
          <TrackedInstagramLink place="footer" className="hover:text-paper transition-colors">Instagram Совета</TrackedInstagramLink>
          <a href="https://instagram.com/arslanainakulov" target="_blank" rel="noopener noreferrer" className="hover:text-paper transition-colors">Instagram Арслана</a>
          <a href="/sreda" className="hover:text-paper transition-colors">
            СРЕДА — второй формат
          </a>
        </div>

        <div className="md:text-right font-mono text-caption tracking-caption uppercase text-mute">
          Закрытый формат · NDA
        </div>
      </div>
    </footer>
  );
}
