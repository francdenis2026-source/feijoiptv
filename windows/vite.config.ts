import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { defineConfig } from "vite";

const aqui = import.meta.dirname;

/* Dois passos: as telas (app/web) e, com --ssr, o servidor interno (app/servidor.cjs). */
export default defineConfig(({ isSsrBuild }) => ({
  root: aqui,
  publicDir: isSsrBuild ? false : path.join(aqui, "../public"),
  resolve: { alias: { "@": path.join(aqui, "../src") }, dedupe: ["react", "react-dom"] },
  plugins: [react(), tailwindcss()],
  build: {
    outDir: path.join(aqui, isSsrBuild ? "app" : "app/web"),
    emptyOutDir: !isSsrBuild,
    chunkSizeWarningLimit: 4000,
    ...(isSsrBuild && {
      rolldownOptions: { output: { format: "cjs" as const, entryFileNames: "servidor.cjs" } },
    }),
  },
}));
