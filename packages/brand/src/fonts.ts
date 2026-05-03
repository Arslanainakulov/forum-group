import { Cormorant_Garamond, Manrope, JetBrains_Mono } from "next/font/google";

// Cormorant Garamond — заголовки (500/600 + italic для лида/цитат)
export const fontSerif = Cormorant_Garamond({
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

// Manrope — корпус, интерфейс
export const fontSans = Manrope({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

// JetBrains Mono — caption-метки uppercase
export const fontMono = JetBrains_Mono({
  subsets: ["latin", "cyrillic"],
  weight: ["500"],
  variable: "--font-mono",
  display: "swap",
});

export const fontVariables = `${fontSerif.variable} ${fontSans.variable} ${fontMono.variable}`;
