import type { Metadata } from "next";
import { fontVariables } from "@forum-group/brand/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "FORUM GROUP — Закрытая форум-группа",
  description:
    "Закрытая форум-группа для зрелых предпринимателей. 5–12 равных. Раз в месяц. Конфиденциально.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={fontVariables}>
      <body className="font-sans bg-ink text-paper antialiased">{children}</body>
    </html>
  );
}
