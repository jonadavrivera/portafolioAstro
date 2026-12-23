/**
 * Punto de entrada modular.
 * La secuencia CORE (Three/GSAP/Lenis) se inicializa en /scripts/core-hero.js
 * tras cargar las librerías por CDN (script clásico, no módulo).
 * El builder Sobre mí y el menú se enganchan desde interactions.js.
 *
 * Se espera DOMContentLoaded para que core-hero registre primero su
 * ScrollTrigger de ventana; si no, un refresh global mide las secciones
 * internas con la ventana Mac todavía escalada.
 */
import { initInteractions } from "./interactions.js";

document.addEventListener("DOMContentLoaded", () => {
  initInteractions();
});
