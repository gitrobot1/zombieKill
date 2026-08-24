import { defineConfig } from "vite";

const target = process.env.VITE_PLATFORM === "tt" ? "tt" : "wx";
const outDir = target === "tt" ? "minigame-tt" : "minigame-wx";
const adId = target === "tt" ? process.env.VITE_TT_AD_REWARD_ID : process.env.VITE_WX_AD_REWARD_ID;

export default defineConfig({
  define: {
    "import.meta.env.VITE_PLATFORM": JSON.stringify(target),
    "import.meta.env.VITE_AD_REWARD_ID": JSON.stringify(adId ?? process.env.VITE_AD_REWARD_ID ?? ""),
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
