/**
 * Punto de entrada modular.
 * Three.js entra recortado desde three-lite.js. GSAP y Lenis se sirven desde el bundle.
 *
 * El hero registra primero su ScrollTrigger de ventana; después se enganchan
 * el builder, las secciones y el menú. Si el orden se invierte, un refresh
 * global mide las secciones internas con la ventana Mac todavía escalada.
 */
import "./motion-libs.js";
import "./three-lite.js";
import { bootCoreHero } from "./core-hero.js";
import { initInteractions } from "./interactions.js";

function startPortfolio() {
  bootCoreHero();
  initInteractions();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", startPortfolio);
} else {
  startPortfolio();
}
