import { LogoMark } from "./LogoMark";

export function Footer() {
  return (
    <footer className="border-t border-line/60 py-14">
      <div className="mx-auto max-w-[1240px] px-6 md:px-12 grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
        <div className="flex items-center gap-3">
          <LogoMark size={28} />
          <span className="font-mono text-caption tracking-caption uppercase text-paper">
            Совет Директоров
          </span>
        </div>
        <div className="font-mono text-caption tracking-caption uppercase text-mute md:text-center">
          By · Arslan Ainakulov · Астана · 2026
        </div>
        <div className="font-mono text-caption tracking-caption uppercase text-mute md:text-right">
          Закрытый формат · по заявке
        </div>
      </div>
    </footer>
  );
}
