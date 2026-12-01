import { defineConfig } from "tsup";

export default defineConfig({
  entry: {
    index: "src/index.ts",
    button: "src/button.tsx",
    input: "src/input.tsx",
    controls: "src/controls.tsx",
    dialog: "src/dialog.tsx",
    overlays: "src/overlays.tsx",
    menu: "src/menu.tsx",
    display: "src/display.tsx",
    toast: "src/toast.tsx",
    states: "src/states.tsx",
    utils: "src/utils.ts",
  },
  format: ["esm"],
  dts: true,
  clean: true,
  sourcemap: true,
  splitting: true,
  treeshake: true,
  external: ["react", "react-dom"],
});
