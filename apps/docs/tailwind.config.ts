import type { Config } from "tailwindcss";
import preset from "@ai-experience/tokens/tailwind-preset";

const config: Config = {
  presets: [preset as Config],
  content: [
    "./src/**/*.{ts,tsx,mdx}",
    "../../packages/primitives/src/**/*.{ts,tsx}",
    "../../packages/react/src/**/*.{ts,tsx}",
  ],
};

export default config;
