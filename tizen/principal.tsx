/* Entrada do aplicativo das TVs Samsung. O player é o mesmo do site. */
import "./compat";
import "./base.css";
import { createRoot } from "react-dom/client";
import App from "../src/player/App";

createRoot(document.getElementById("raiz")!).render(<App />);

/* "Concluído" no teclado da TV: o próximo OK já confirma o formulário. */
document.addEventListener("keydown", (e) => {
  if (e.keyCode !== 65376) return;
  const a = document.activeElement;
  if (a instanceof HTMLInputElement)
    a.form?.querySelector<HTMLElement>("button:not([type=button])")?.focus();
});
