import isPseudo from "@csstools/postcss-is-pseudo-class";
import react from "@vitejs/plugin-react";
import { cpSync, mkdirSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";
import { misturasPorTema, paraTvAntiga } from "./css-antigo";

const aqui = import.meta.dirname;
const saida = path.join(aqui, "dist");

export default defineConfig({
  root: aqui,
  base: "./",
  publicDir: false,
  resolve: { alias: { "@": path.join(aqui, "../src") }, dedupe: ["react", "react-dom"] },
  css: {
    postcss: {
      plugins: [paraTvAntiga(), isPseudo({ onComplexSelector: "warning" }), misturasPorTema()],
    },
  },
  plugins: [
    react(),
    {
      name: "pacote-da-tv",
      transformIndexHtml: {
        order: "post",
        /* a TV abre o arquivo direto do disco, onde o navegador recusa módulos */
        handler: (html) =>
          html
            .replace(/\s*<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/, "")
            .replace(/ crossorigin/g, "")
            .replace("</body>", `<script src="./app.js"></script>\n  </body>`),
      },
      closeBundle() {
        mkdirSync(path.join(saida, "img"), { recursive: true });
        const img = path.join(aqui, "../public/img");
        for (const n of ["fotos", "capa-feijoflix.jpg"])
          cpSync(path.join(img, n), path.join(saida, "img", n), { recursive: true });
        for (const n of ["config.xml", "icon.png"]) cpSync(path.join(aqui, n), path.join(saida, n));
      },
    },
  ],
  build: {
    outDir: saida,
    emptyOutDir: true,
    target: "chrome63",
    cssTarget: "chrome63",
    modulePreload: false,
    chunkSizeWarningLimit: 4000,
    reportCompressedSize: false,
    rolldownOptions: {
      checks: { emptyImportMeta: false },
      output: {
        format: "iife",
        codeSplitting: false,
        entryFileNames: "app.js",
        assetFileNames: "arquivos/[name][extname]",
      },
    },
  },
});
