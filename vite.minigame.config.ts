import { defineConfig } from "vite";

const target = process.env.VITE_PLATFORM === "tt" ? "tt" : "wx";
const outDir = target === "tt" ? "minigame-tt" : "minigame-wx";

export default defineConfig({
  define: {
    "import.meta.env.VITE_PLATFORM": JSON.stringify(target),
  },
  build: {
    outDir,
    emptyOutDir: false,
    lib: {
      entry: "src/main.ts",
      name: "ZombieKill",
      fileName: () => "game.js",
      formats: ["iife"],
    },
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
    minify: true,
    target: "es2018",
  },
});
