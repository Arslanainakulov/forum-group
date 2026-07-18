import { Montserrat, Lora, JetBrains_Mono } from "next/font/google";

// Lato (бренд СРЕДА) не поддерживает кириллицу в Google Fonts.
// Montserrat 900 — ближайший тяжёлый гротеск с кириллицей для заголовков.
export const sredaHead = Montserrat({
  subsets: ["latin", "cyrillic"],
  weight: ["700", "900"],
  variable: "--font-sreda-head",
  display: "swap",
});

// Lora Italic — акцент/цитата (кириллица поддерживается).
export const sredaSerif = Lora({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500"],
  style: ["italic", "normal"],
  variable: "--font-sreda-serif",
  display: "swap",
});

// JetBrains Mono — метки/даты/реквизиты.
export const sredaMono = JetBrains_Mono({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500"],
  variable: "--font-sreda-mono",
  display: "swap",
});

export const sredaFontVars = `${sredaHead.variable} ${sredaSerif.variable} ${sredaMono.variable}`;
