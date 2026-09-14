"use client";

import Link from "next/link";
import { trackBoardEvent } from "./board/analytics";

type Props = {
  href: string;
  variant?: "primary" | "ghost";
  children: React.ReactNode;
  external?: boolean;
  place?: "header" | "hero" | "selection" | "final" | "sticky";
  size?: "default" | "compact";
  className?: string;
};

export function CTAButton({ href, variant = "primary", children, external, place, size = "default", className: extraClassName = "" }: Props) {
  const base =
    size === "compact"
      ? "inline-flex h-9 items-center justify-center whitespace-nowrap rounded-full px-3 text-[12px] font-medium tracking-wide transition-colors duration-200 sm:h-10 sm:px-4 sm:text-[13px]"
      : "inline-flex items-center justify-center px-7 py-3 text-[14px] font-medium tracking-wide rounded-full transition-colors duration-200";
  const styles =
    variant === "primary"
      ? "bg-brass text-ink hover:bg-[#caa162]"
      : "border border-line text-paper hover:border-sand";

  const className = `${base} ${styles} ${extraClassName}`;
  const onClick = () => {
    if (place) trackBoardEvent("cta_click", { place });
    if (href.includes("wa.me/")) trackBoardEvent("whatsapp_open", { place: place || "other" });
  };

  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className} onClick={onClick}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className} onClick={onClick}>
      {children}
    </Link>
  );
}
