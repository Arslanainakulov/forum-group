import { Inter, Lora, JetBrains_Mono } from "next/font/google";

// ===== Дизайн «Агрессия как ресурс» (новый /sreda) =====
// Lora — заголовки/цитаты (serif, 400/600 + italic). Кириллица поддерживается.
export const aggSerif = Lora({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-u-serif",
  display: "swap",
});

// Inter — основной текст/кнопки (sans).
export const aggSans = Inter({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600"],
  variable: "--font-u-sans",
  display: "swap",
});

// JetBrains Mono — метки/даты/реквизиты (mono).
export const aggMono = JetBrains_Mono({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500"],
  variable: "--font-u-mono",
  display: "swap",
});

export const aggFontVars = `${aggSerif.variable} ${aggSans.variable} ${aggMono.variable}`;
