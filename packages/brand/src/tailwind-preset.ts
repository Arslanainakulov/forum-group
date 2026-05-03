import type { Config } from "tailwindcss";
import { colors } from "./tokens";

const preset: Partial<Config> = {
  theme: {
    extend: {
      colors: {
        ink: colors.ink,
        anthracite: colors.anthracite,
        paper: colors.paper,
        sand: colors.sand,
        brass: colors.brass,
        mute: colors.mute,
        bordeaux: colors.bordeaux,
        khaki: colors.khaki,
        line: colors.line,
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Cormorant Garamond", "Georgia", "serif"],
        sans: ["var(--font-sans)", "Manrope", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "JetBrains Mono", "ui-monospace", "monospace"],
      },
      letterSpacing: {
        caption: "0.2em",
        wide3: "0.3em",
      },
      fontSize: {
        // Иерархия из брендбука «Орбита»
        h1: ["64px", { lineHeight: "68px", letterSpacing: "-0.01em" }],
        h2: ["40px", { lineHeight: "44px", letterSpacing: "-0.01em" }],
        h3: ["24px", { lineHeight: "28px" }],
        body: ["16px", { lineHeight: "26px" }],
        quote: ["20px", { lineHeight: "28px" }],
        caption: ["11px", { letterSpacing: "0.2em" }],
      },
    },
  },
};

export default preset;
