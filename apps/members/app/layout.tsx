import type { Metadata } from "next";
import { fontVariables } from "@forum-group/brand/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Forum Group — Мой цикл",
  description: "Личный кабинет участника Forum Group.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={fontVariables}>
      <body className="font-sans bg-ink text-paper antialiased">{children}</body>
    </html>
  );
}
