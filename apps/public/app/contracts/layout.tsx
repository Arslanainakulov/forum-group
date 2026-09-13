import { fontVariables } from "@forum-group/brand/fonts";
import "../globals.css";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={fontVariables}>
      <body className="font-sans bg-ink text-paper antialiased">{children}</body>
    </html>
  );
}
