import type { Config } from "tailwindcss";
import preset from "@ai-experience/tokens/tailwind-preset";

const config: Config = {
  presets: [preset as Config],
  content: ["./src/**/*.{ts,tsx}", "../primitives/src/**/*.{ts,tsx}"],
};

export default config;
