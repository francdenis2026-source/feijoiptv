import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { defineConfig } from "vite";

const aqui = import.meta.dirname;

export default defineConfig({
  root: path.join(aqui, "web"),
  publicDir: path.join(aqui, "../public"),
  resolve: { alias: { "@": path.join(aqui, "../src") }, dedupe: ["react", "react-dom"] },
  plugins: [react(), tailwindcss()],
  worker: { format: "es" },
  build: {
    outDir: path.join(aqui, "app/src/main/assets/web"),
    emptyOutDir: true,
    chunkSizeWarningLimit: 4000,
  },
});
