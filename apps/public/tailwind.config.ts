import type { Config } from "tailwindcss";
import brandPreset from "@forum-group/brand/tailwind-preset";

const config: Config = {
  presets: [brandPreset as Config],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "../../packages/brand/src/**/*.{ts,tsx}",
  ],
  theme: { extend: {} },
  plugins: [],
};

export default config;
