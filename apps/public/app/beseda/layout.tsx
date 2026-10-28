import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "БЕСЕДА — закрытый круг на год. Астана, 2026",
  description:
    "Закрытый круг на год для 10–12 человек. Раз в месяц, два дня, одна комната. Говорить с другим, чтобы услышать себя.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "БЕСЕДА — закрытый круг на год",
    description: "Говорить с другим. Услышать себя. Астана, 2026.",
    type: "website",
  },
  icons: { icon: "/beseda/logo/beseda-znak-temnyy.svg" },
};

export const viewport: Viewport = {
  themeColor: "#004741",
};

export default function BesedaLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <head>
        <link rel="stylesheet" href="/beseda/brand.css" />
      </head>
      <body className="bes">{children}</body>
    </html>
  );
}
