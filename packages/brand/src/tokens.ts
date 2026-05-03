// Brand tokens — концепция «Орбита» · FORUM GROUP · 2026
// Источник: «FORUM GROUP — Брендбук · Орбита.pdf», раздел 09 «Цвет».
//
// Правило золота: Латунь занимает не более 8% площади любого носителя.
// Никогда не используется как фон. Только тонкие линии, точки, акцентные слова.

export const colors = {
  // База / поверхности
  ink: "#14110D",        // Графит — основной фон
  anthracite: "#1C1812", // Антрацит — вторая поверхность
  paper: "#EDE3CA",      // Молочный — светлый альт. фон / текст на тёмном
  sand: "#C9B58F",       // Песочный — вторичный текст на тёмном

  // Акцент (max 8%)
  brass: "#B58A4F",      // Латунь — единственный цветной акцент

  // Подписи / опционально
  mute: "#A39A82",       // Серый — caption
  bordeaux: "#3F2017",   // Бордовый — опц.
  khaki: "#3A3528",      // Хаки — опц.

  // Линии
  line: "#2D281F",       // Тонкие границы и разделители на тёмном
} as const;

export type ColorToken = keyof typeof colors;

// Типографическая иерархия из брендбука (раздел 10)
export const typography = {
  h1: { size: "64px", lineHeight: "68px", tracking: "-0.01em" },
  h2: { size: "40px", lineHeight: "44px", tracking: "-0.01em" },
  h3: { size: "24px", lineHeight: "28px" },
  body: { size: "16px", lineHeight: "26px" },
  quote: { size: "20px", lineHeight: "28px", italic: true },
  caption: { size: "11px", letterSpacing: "0.2em", uppercase: true },
} as const;
