/**
 * Punto de entrada modular.
 * La secuencia CORE (Three/GSAP/Lenis) se inicializa en core-hero.js
 * tras cargar las librerías por CDN (script clásico, no módulo).
 * El builder Sobre mí (navegador en vivo) se engancha desde interactions.js.
 */
import { initInteractions } from "./interactions.js?v=certs-14";

document.addEventListener("DOMContentLoaded", () => {
  initInteractions();
});
