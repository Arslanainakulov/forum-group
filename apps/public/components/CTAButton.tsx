"use client";

import Link from "next/link";
import { trackBoardEvent } from "./board/analytics";

type Props = {
  href: string;
  variant?: "primary" | "ghost";
  children: React.ReactNode;
  external?: boolean;
  place?: "hero" | "selection" | "final" | "sticky";
};

export function CTAButton({ href, variant = "primary", children, external, place }: Props) {
  const base =
    "inline-flex items-center justify-center px-7 py-3 text-[14px] font-medium tracking-wide rounded-full transition-colors duration-200";
  const styles =
    variant === "primary"
      ? "bg-brass text-ink hover:bg-[#caa162]"
      : "border border-line text-paper hover:border-sand";

  const className = `${base} ${styles}`;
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
