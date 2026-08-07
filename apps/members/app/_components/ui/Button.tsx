// Shared button primitive — promotes the CTA style /cycle already used
// ("rounded-full bg-brass text-ink") into one place instead of every page
// hand-rolling its own button classes (admin used a plain unstyled <button>,
// facilitator had no buttons at all, login's submit was bare text).
// Server-Component safe: no state, no client-only APIs, renders <a> or <button>.

import type { ButtonHTMLAttributes, AnchorHTMLAttributes, ReactNode } from "react";

// Two shape families, deliberately, not one: "solid/outline/ghost" are page-level actions
// (the one CTA on a screen, a secondary action next to it) and stay pill-shaped, matching
// the brass CTA /cycle already established. "utility" is the row-level, repeated-many-
// times-per-screen action (admin's per-participant Деактивировать/Выдать пароль/pacing
// buttons) — small and rectangular, because a row of five pill buttons per participant
// reads as noisy in a way a row of five compact rectangular ones doesn't. Documented
// exception to "one corner-radius scale", not drift: the two families never appear
// side-by-side for the same action.
type Variant = "solid" | "outline" | "ghost" | "utility";
type Size = "sm" | "md" | "xs";

const base =
  "inline-flex items-center justify-center gap-2 font-medium tracking-wide " +
  "transition-colors active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none " +
  "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brass focus-visible:ring-offset-2 focus-visible:ring-offset-ink";

const sizes: Record<Size, string> = {
  xs: "px-2.5 py-1.5 text-[11px] rounded-md",
  sm: "px-4 py-2 text-xs rounded-full",
  md: "px-6 py-3 text-sm rounded-full",
};

const variants: Record<Variant, string> = {
  solid: "bg-brass text-ink hover:bg-[#caa162]",
  outline: "border border-line text-paper hover:border-brass hover:text-brass",
  ghost: "text-mute hover:text-sand",
  utility: "border border-line text-sand hover:border-brass/50 hover:text-brass",
};

type CommonProps = {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
  className?: string;
};

type ButtonProps = CommonProps &
  ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };

type LinkProps = CommonProps &
  AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

export function Button({ variant = "solid", size = "md", children, className = "", href, ...rest }: ButtonProps | LinkProps) {
  const classes = `${base} ${sizes[size]} ${variants[variant]} ${className}`;
  if (href !== undefined) {
    return (
      <a href={href} className={classes} {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}>
        {children}
      </a>
    );
  }
  return (
    <button className={classes} {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)}>
      {children}
    </button>
  );
}
