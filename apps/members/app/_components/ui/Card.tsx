// Shared card primitive — the "rounded-xl border border-line bg-anthracite p-4/p-6"
// pattern already used on /cycle, extracted so admin/facilitator stop reinventing
// slightly different radii/padding per page (admin used a plain "rounded border").

import type { HTMLAttributes, ReactNode } from "react";

type CardProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  /** Left accent bar in brass — reserve for the one most important card on a
   * screen (e.g. "Следующее действие"). Using it on every card defeats the point. */
  accent?: boolean;
  padding?: "sm" | "md" | "lg";
};

const paddings = {
  sm: "p-4",
  md: "p-5 sm:p-6",
  lg: "p-6 sm:p-8",
};

export function Card({ children, accent = false, padding = "sm", className = "", ...rest }: CardProps) {
  return (
    <div
      className={`relative rounded-xl border border-line bg-anthracite ${paddings[padding]} ${
        accent ? "overflow-hidden" : ""
      } ${className}`}
      {...rest}
    >
      {accent && <span className="absolute left-0 top-0 bottom-0 w-[3px] bg-brass" aria-hidden />}
      {children}
    </div>
  );
}

export function CardLabel({ children }: { children: ReactNode }) {
  return <h2 className="font-mono text-[11px] tracking-[0.14em] uppercase text-mute mb-2">{children}</h2>;
}
