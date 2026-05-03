import Link from "next/link";

type Props = {
  href: string;
  variant?: "primary" | "ghost";
  children: React.ReactNode;
  external?: boolean;
};

export function CTAButton({ href, variant = "primary", children, external }: Props) {
  const base =
    "inline-flex items-center justify-center px-7 py-3 text-[14px] font-medium tracking-wide rounded-full transition-colors duration-200";
  const styles =
    variant === "primary"
      ? "bg-brass text-ink hover:bg-[#caa162]"
      : "border border-line text-paper hover:border-sand";

  const className = `${base} ${styles}`;

  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
