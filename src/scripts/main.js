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
import { goToSection } from "./navigation.js";

function startPortfolio() {
  bootCoreHero();
  initInteractions();

  const hash = window.location.hash;
  if (hash && /^#(sobre-mi|experiencia|proyectos|mas-proyectos|tecnologias|proceso|formacion|cierre)$/.test(hash)) {
    window.setTimeout(() => {
      goToSection(hash);
    }, 260);
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", startPortfolio);
} else {
  startPortfolio();
}
