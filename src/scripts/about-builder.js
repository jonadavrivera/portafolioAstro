/**
 * ABOUT BUILDER — navegador a pantalla completa dentro de #mac-window
 *
 * Un solo dueño del wheel cuando la ventana es interactiva:
 *  1) build incompleto + scroll abajo (arriba del body) → construye
 *  2) hay overflow y hay margen en esa dirección → scroll interno
 *  3) en el borde → Lenis / página (hero CORE)
 *
 * El scroll nativo del contenedor no compite con el de la página.
 */

import { syncExperienceChrome } from "./experience-pipeline.js";
import { syncProjectsChrome } from "./projects-gallery.js";
import { syncClosingChrome } from "./closing-pipeline.js";
import { goToSection } from "./navigation.js";

export function initAboutBuilder() {
  const gsap = window.gsap;
  const ScrollToPlugin = window.ScrollToPlugin;

  const stage = document.getElementById("about-builder-stage");
  const macWindow = document.getElementById("mac-window");
  const macBody = document.getElementById("mac-body");
  const browserViewport = document.getElementById("browser-viewport");

  if (!gsap || !stage || !macWindow || !macBody || !browserViewport) return null;
  if (ScrollToPlugin) gsap.registerPlugin(ScrollToPlugin);

  // El JS controla el wheel; Lenis no debe ignorar este nodo.
  macBody.removeAttribute("data-lenis-prevent");

  const root = "#about-builder-stage";
  const q = (sel) =>
    sel
      .split(",")
      .map((part) => root + " " + part.trim())
      .join(", ");

  const phasePills = stage.querySelectorAll(".phase-pill");
  const liveCssReadout = document.getElementById("live-css-readout");
  const toggleBlueprintBtn = document.getElementById("toggle-blueprint-btn");
  const portraitRing = document.getElementById("portrait-ring");
  const profilePhoto = document.getElementById("profile-photo");
  const navToast = document.getElementById("nav-toast");

  if (profilePhoto) {
    profilePhoto.addEventListener("error", () => {
      const fallback = profilePhoto.getAttribute("data-fallback");
      if (fallback && profilePhoto.src !== fallback) profilePhoto.src = fallback;
    });
  }

  stage.querySelectorAll(".spotlight-card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", e.clientX - rect.left + "px");
      card.style.setProperty("--my", e.clientY - rect.top + "px");
    });
  });

  let manualBlueprint = false;
  if (toggleBlueprintBtn) {
    toggleBlueprintBtn.addEventListener("click", () => {
      manualBlueprint = !manualBlueprint;
      stage.classList.toggle("show-blueprint-manual", manualBlueprint);
      toggleBlueprintBtn.textContent = manualBlueprint ? "[×] Guías ON" : "[ ] Guías";
      toggleBlueprintBtn.classList.toggle("is-on", manualBlueprint);
    });
  }

  let toastTimer = null;
  stage.querySelectorAll(".nav-link-item").forEach((link) => {
    link.addEventListener("click", (e) => {
      const href = link.getAttribute("href");
      const label = link.getAttribute("data-target-label");
      if (!href || !href.startsWith("#")) return;

      e.preventDefault();
      goToSection(href);

      if (!navToast) return;
      navToast.textContent = "→ " + (label || href);
      navToast.style.opacity = "1";
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        navToast.style.opacity = "0";
      }, 1800);
    });
  });

  const PHASE_CSS = [
    "display: grid; grid-template-columns: 4fr 8fr;",
    "border-radius: 9999px; align-items: center; gap: 40px;",
    "backdrop-filter: blur(16px); box-shadow: 0 0 28px;",
    "status: 200 OK · layout-shift: 0.000 · ready;",
  ];
  const PHASE_TARGETS = [0.12, 0.42, 0.72, 1.0];

  function readingRatio() {
    const sceneH = browserViewport.offsetHeight;
    if (sceneH <= 0) return 0;
    return Math.max(0, Math.min(1, macBody.scrollTop / Math.max(1, sceneH * 0.55)));
  }

  function applyPhaseUi(buildProgress, reading = 0) {
    const p = buildProgress;
    let idx = 0;
    if (p >= 0.8) idx = 3;
    else if (p >= 0.52) idx = 2;
    else if (p >= 0.24) idx = 1;

    if (liveCssReadout) liveCssReadout.textContent = PHASE_CSS[idx];
    if (portraitRing) portraitRing.classList.toggle("is-lit", p >= 0.56 || reading > 0);

    phasePills.forEach((pill, i) => {
      pill.classList.toggle("is-active", reading > 0.02 ? i === 3 : i === idx);
    });

    if (p >= 1) {
      const inspectingClosing = syncClosingChrome();
      const inspectingProjects = !inspectingClosing && syncProjectsChrome();
      if (!inspectingClosing && !inspectingProjects) {
        syncExperienceChrome();
      }
    }
  }

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion) {
    gsap.set(q(".grid-col-line"), { scaleY: 1, opacity: 0 });
    gsap.set(q(".wf-outline, .wf-tag, .corner-handle, .wf-guide-layer"), { opacity: 0 });
    gsap.set("#artboard-frame", { scale: 1 });
    gsap.set("#block-portrait, #block-nav, #block-header, #block-bio", {
      x: 0,
      y: 0,
      scale: 1,
      opacity: 1,
    });
    gsap.set(q(".nav-link-item, .bio-paragraph"), { x: 0, y: 0, opacity: 1 });
    gsap.set("#bio-divider", { scaleX: 1 });
    gsap.set("#portrait-photo-layer", { clipPath: "inset(0% 0% 0% 0%)" });
    applyPhaseUi(1, 1);
    macBody.addEventListener(
      "scroll",
      () => {
        applyPhaseUi(1, readingRatio());
      },
      { passive: true }
    );
    return {
      refresh: () => {
        applyPhaseUi(1, readingRatio());
      },
      setBuildProgress: () => {
        applyPhaseUi(1, readingRatio());
      },
      getBuildProgress: () => 1,
      kill: () => {},
      timeline: null,
    };
  }

  function applyBuildStartState() {
    gsap.set(q(".grid-col-line"), { scaleY: 0, opacity: 0 });
    gsap.set("#artboard-frame", { scale: 0.93, borderColor: "rgba(255, 255, 255, 0.08)" });
    gsap.set(q(".wf-outline, .wf-tag, .corner-handle"), { opacity: 0 });
    gsap.set("#block-portrait", { x: -30, y: 14, scale: 0.92, opacity: 0 });
    gsap.set("#block-nav", { y: 26, scale: 0.95, opacity: 0 });
    gsap.set(q(".nav-link-item"), { x: -10, opacity: 0 });
    gsap.set("#block-header", { x: 34, y: -14, opacity: 0 });
    gsap.set("#bio-divider", { scaleX: 0 });
    gsap.set("#block-bio", { x: 24, y: 18, opacity: 0 });
    gsap.set(q(".bio-paragraph"), { y: 12, opacity: 0 });
    gsap.set("#snap-guide-h", { opacity: 0 });
    gsap.set("#portrait-scanbar", { clearProps: "bottom,opacity" });
    gsap.set("#portrait-photo-layer", { clipPath: "inset(100% 0% 0% 0%)" });
    gsap.set(q(".wf-guide-layer"), { clearProps: "opacity" });
    if (portraitRing) portraitRing.classList.remove("is-lit");
  }

  applyBuildStartState();

  const buildTl = gsap.timeline({ paused: true });

  buildTl
    .to(q(".grid-col-line"), { scaleY: 1, opacity: 1, stagger: 0.015, duration: 0.16, ease: "power2.out" }, 0)
    .to(q(".wf-outline, .wf-tag, .corner-handle"), { opacity: 0.85, duration: 0.14, ease: "power2.out" }, 0.06)
    .to("#block-portrait", { opacity: 1, duration: 0.14, ease: "power2.out" }, 0.1)
    .to("#block-header", { opacity: 1, duration: 0.14, ease: "power2.out" }, 0.14)
    .to("#snap-guide-h", { opacity: 0.75, duration: 0.08 }, 0.24)
    .to("#block-portrait", { x: 0, y: 0, scale: 1, duration: 0.22, ease: "power3.out" }, 0.24)
    .to("#block-header", { x: 0, y: 0, duration: 0.2, ease: "power3.out" }, 0.26)
    .to("#bio-divider", { scaleX: 1, duration: 0.18, ease: "power2.out" }, 0.3)
    .to("#portrait-scanbar", { opacity: 0.95, duration: 0.04 }, 0.28)
    .to("#portrait-scanbar", { bottom: "100%", duration: 0.24, ease: "power2.inOut" }, 0.28)
    .to("#portrait-photo-layer", { clipPath: "inset(0% 0% 0% 0%)", duration: 0.24, ease: "power2.inOut" }, 0.28)
    .to("#portrait-scanbar", { opacity: 0, duration: 0.05 }, 0.5)
    .to("#block-bio", { x: 0, y: 0, opacity: 1, duration: 0.18, ease: "power3.out" }, 0.34)
    .to(q(".bio-paragraph"), { y: 0, opacity: 1, stagger: 0.05, duration: 0.14, ease: "power2.out" }, 0.38)
    .to("#snap-guide-h", { opacity: 0, duration: 0.1 }, 0.48)
    .to("#block-nav", { y: 0, scale: 1, opacity: 1, duration: 0.18, ease: "power3.out" }, 0.54)
    .to(q(".nav-link-item"), { x: 0, opacity: 1, stagger: 0.045, duration: 0.14, ease: "power2.out" }, 0.6)
    .to(q(".wf-outline, .wf-tag, .corner-handle"), { opacity: 0, duration: 0.16, ease: "power2.inOut" }, 0.8)
    .to(q(".wf-guide-layer"), { opacity: 0, duration: 0.18, ease: "power2.inOut" }, 0.82)
    .to("#artboard-frame", { scale: 1, borderColor: "rgba(255, 255, 255, 0.14)", duration: 0.18, ease: "power2.out" }, 0.82);

  const BUILD_SENSITIVITY = 0.00115;

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function isInteractive() {
    return macWindow.classList.contains("is-interactive");
  }

  function bodyMetrics() {
    const max = Math.max(0, macBody.scrollHeight - macBody.clientHeight);
    const top = macBody.scrollTop;
    return {
      max,
      top,
      hasOverflow: max > 2,
      atTop: top <= 2,
      atBottom: top >= max - 2,
    };
  }

  function scrollPageBy(deltaY) {
    const lenis = window.__portfolioLenis;
    if (lenis && typeof lenis.scrollTo === "function") {
      const current = typeof lenis.scroll === "number" ? lenis.scroll : window.scrollY || 0;
      lenis.scrollTo(Math.max(0, current + deltaY), { immediate: true });
      if (window.ScrollTrigger) window.ScrollTrigger.update();
      return;
    }
    window.scrollBy(0, deltaY);
  }

  function setBuildProgress(progress) {
    const p = clamp(progress, 0, 1);
    buildTl.progress(p);
    if (p < 1) macBody.scrollTop = 0;
    applyPhaseUi(p, p >= 1 ? readingRatio() : 0);
    syncBodyScrollLock();
    return p;
  }

  /** Overflow interno solo cuando el build terminó y el contenido no cabe. */
  function syncBodyScrollLock() {
    const buildDone = buildTl.progress() >= 1;
    const { hasOverflow } = bodyMetrics();
    const allowInner = isInteractive() && buildDone && hasOverflow;
    const wasLocked = macBody.classList.contains("is-scroll-locked");
    macBody.classList.toggle("is-scroll-locked", !allowInner);
    if (!allowInner && macBody.scrollTop !== 0) macBody.scrollTop = 0;
    if (wasLocked && allowInner && window.ScrollTrigger) {
      requestAnimationFrame(() => window.ScrollTrigger.refresh());
    }
  }

  let wheelTarget = 0;
  let wheelRaf = 0;
  let wheelLastTime = 0;
  let lastAppliedScroll = 0;

  function cancelWheelSmooth() {
    if (wheelRaf) {
      cancelAnimationFrame(wheelRaf);
      wheelRaf = 0;
    }
    wheelTarget = macBody.scrollTop;
    lastAppliedScroll = macBody.scrollTop;
  }

  function tickWheelSmooth(now) {
    if (!wheelRaf) return;
    if (Math.abs(macBody.scrollTop - lastAppliedScroll) > 2) {
      wheelTarget = macBody.scrollTop;
      lastAppliedScroll = macBody.scrollTop;
      wheelRaf = 0;
      return;
    }

    const dt = wheelLastTime ? Math.min(0.05, (now - wheelLastTime) / 1000) : 0.016;
    wheelLastTime = now;
    const max = Math.max(0, macBody.scrollHeight - macBody.clientHeight);
    wheelTarget = clamp(wheelTarget, 0, max);

    const diff = wheelTarget - macBody.scrollTop;
    if (Math.abs(diff) < 0.45) {
      macBody.scrollTop = wheelTarget;
      lastAppliedScroll = macBody.scrollTop;
      wheelRaf = 0;
      applyPhaseUi(1, readingRatio());
      return;
    }

    const factor = 1 - Math.exp(-dt * 12.5);
    const next = macBody.scrollTop + diff * factor;
    macBody.scrollTop = next;
    lastAppliedScroll = macBody.scrollTop;
    applyPhaseUi(1, readingRatio());
    wheelRaf = requestAnimationFrame(tickWheelSmooth);
  }

  function smoothWheelBy(deltaY) {
    if (reduceMotion) {
      macBody.scrollTop += deltaY;
      applyPhaseUi(1, readingRatio());
      return;
    }
    if (!wheelRaf) {
      wheelTarget = macBody.scrollTop;
      lastAppliedScroll = macBody.scrollTop;
      wheelLastTime = 0;
    }
    const max = Math.max(0, macBody.scrollHeight - macBody.clientHeight);
    wheelTarget = clamp(wheelTarget + deltaY, 0, max);
    if (!wheelRaf) {
      wheelRaf = requestAnimationFrame(tickWheelSmooth);
    }
  }

  function routeDelta(deltaY, isTouch = false) {
    if (!deltaY || !isInteractive()) return false;

    const buildP = buildTl.progress();
    const { max, hasOverflow, atTop, atBottom } = bodyMetrics();

    // 1) Construir (solo arriba del body, hacia abajo)
    if (buildP < 1 && deltaY > 0 && atTop) {
      cancelWheelSmooth();
      setBuildProgress(buildP + deltaY * BUILD_SENSITIVITY);
      return true;
    }

    // 2) Scroll interno solo si hay overflow y margen en esa dirección
    if (buildP >= 1 && hasOverflow) {
      const targetAtBottom = wheelRaf ? wheelTarget >= max - 2 && atBottom : atBottom;
      const targetAtTop = wheelRaf ? wheelTarget <= 2 && atTop : atTop;

      if (deltaY > 0 && !targetAtBottom) {
        if (isTouch) {
          cancelWheelSmooth();
          macBody.scrollTop += deltaY;
          applyPhaseUi(1, readingRatio());
        } else {
          smoothWheelBy(deltaY);
        }
        return true;
      }
      if (deltaY < 0 && !targetAtTop) {
        if (isTouch) {
          cancelWheelSmooth();
          macBody.scrollTop += deltaY;
          applyPhaseUi(1, readingRatio());
        } else {
          smoothWheelBy(deltaY);
        }
        return true;
      }
    }

    // 3) Borde / sin overflow → página (hero). Subir desde arriba siempre vuelve al CORE.
    cancelWheelSmooth();
    scrollPageBy(deltaY);
    return true;
  }

  function scrollProjectCase(target, deltaY) {
    const dialog = target?.closest?.("#project-case");
    if (!dialog || dialog.hidden) return false;

    let node = target instanceof Element ? target : target?.parentElement;
    while (node && dialog.contains(node)) {
      const overflow = getComputedStyle(node).overflowY;
      if (
        (overflow === "auto" || overflow === "scroll") &&
        node.scrollHeight > node.clientHeight + 1
      ) {
        const canScroll =
          (deltaY > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1) ||
          (deltaY < 0 && node.scrollTop > 0);
        if (canScroll) {
          node.scrollTop += deltaY;
          break;
        }
      }
      node = node.parentElement;
    }
    return true;
  }

  function onWheel(event) {
    if (event.ctrlKey) return;
    if (!isInteractive()) return;
    if (!macWindow.contains(event.target) && event.target !== macWindow) return;

    const dialog = event.target?.closest?.("#project-case");
    if (dialog && !dialog.hidden) {
      // Dejar que el navegador gestione el scroll nativo con inercia dentro del modal
      if (event.target.closest(".project-case__landing-scroll")) {
        event.stopPropagation();
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    const multiplier =
      event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? macBody.clientHeight : 1;
    routeDelta(event.deltaY * multiplier, false);
  }

  // capture: el body no debe comerse el wheel antes que el broker
  macWindow.addEventListener("wheel", onWheel, { passive: false, capture: true });

  function isCertCarouselTarget(target) {
    return Boolean(target && target.closest && target.closest("[data-cert-carousel]"));
  }

  let touchY = null;
  let touchX = null;
  let touchOnCertCarousel = false;
  let certCarouselAxis = null;
  macWindow.addEventListener(
    "touchstart",
    (e) => {
      touchOnCertCarousel = isCertCarouselTarget(e.target);
      certCarouselAxis = null;
      if (e.touches[0]) {
        touchY = e.touches[0].clientY;
        touchX = e.touches[0].clientX;
      }
    },
    { passive: true, capture: true }
  );
  macWindow.addEventListener(
    "touchmove",
    (e) => {
      if (!isInteractive() || touchY == null || !e.touches[0]) return;
      const x = e.touches[0].clientX;
      const y = e.touches[0].clientY;
      if (touchOnCertCarousel) {
        if (!certCarouselAxis) {
          const dx = Math.abs(x - (touchX ?? x));
          const dy = Math.abs(y - touchY);
          if (dx < 8 && dy < 8) return;
          certCarouselAxis = dx > dy ? "x" : "y";
        }
        if (certCarouselAxis === "x") return;
      }
      if (e.target?.closest?.("#project-case .project-case__landing-scroll")) {
        return;
      }
      const delta = touchY - y;
      touchY = y;
      e.preventDefault();
      if (scrollProjectCase(e.target, delta)) return;
      routeDelta(delta, true);
    },
    { passive: false, capture: true }
  );
  macWindow.addEventListener(
    "touchend",
    () => {
      touchOnCertCarousel = false;
      certCarouselAxis = null;
      touchY = null;
      touchX = null;
    },
    { passive: true, capture: true }
  );

  macBody.addEventListener(
    "scroll",
    () => {
      if (buildTl.progress() >= 1) applyPhaseUi(1, readingRatio());
      syncBodyScrollLock();
      if (window.ScrollTrigger) window.ScrollTrigger.update();
    },
    { passive: true }
  );

  let wasInteractive = isInteractive();
  let teardownTl = null;

  function killTeardown() {
    if (teardownTl) {
      teardownTl.kill();
      teardownTl = null;
    }
  }

  function finishResetToStart() {
    buildTl.progress(0).pause();
    applyBuildStartState();
    buildTl.invalidate();
    applyPhaseUi(0, 0);
    syncBodyScrollLock();
    teardownTl = null;
  }

  /** Limpieza suave 04 → 01 al salir del fullscreen (no salto brusco). */
  function resetBuildSequence() {
    macBody.scrollTop = 0;
    killTeardown();
    buildTl.pause();

    const fromProgress = buildTl.progress();
    if (fromProgress <= 0.02) {
      finishResetToStart();
      return;
    }

    applyPhaseUi(Math.max(0.2, fromProgress * 0.55), 0);

    teardownTl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      onComplete: finishResetToStart,
    });
    teardownTl.timeScale(0.72);

    teardownTl
      .to(
        q(".nav-link-item"),
        { x: -8, opacity: 0, stagger: { each: 0.05, from: "end" }, duration: 0.35 },
        0
      )
      .to("#block-nav", { y: 18, scale: 0.96, opacity: 0, duration: 0.4 }, 0.05)
      .to(
        q(".bio-paragraph"),
        { y: 10, opacity: 0, stagger: { each: 0.06, from: "end" }, duration: 0.4 },
        0.08
      )
      .to("#block-bio", { y: 14, opacity: 0, duration: 0.42 }, 0.12)
      .to("#bio-divider", { scaleX: 0, duration: 0.45 }, 0.18)
      .to("#block-header", { x: 20, y: -8, opacity: 0, duration: 0.48 }, 0.22)
      .to(
        "#portrait-photo-layer",
        { clipPath: "inset(100% 0% 0% 0%)", duration: 0.55, ease: "power3.inOut" },
        0.2
      )
      .to("#block-portrait", { scale: 0.94, opacity: 0, duration: 0.5 }, 0.28)
      .to(
        q(".wf-outline, .wf-tag, .corner-handle"),
        { opacity: 0.35, duration: 0.3 },
        0.15
      )
      .to(q(".wf-outline, .wf-tag, .corner-handle"), { opacity: 0, duration: 0.35 }, 0.45)
      .to(q(".grid-col-line"), { scaleY: 0, opacity: 0, stagger: 0.02, duration: 0.4 }, 0.35)
      .to(
        "#artboard-frame",
        { scale: 0.93, borderColor: "rgba(255, 255, 255, 0.08)", duration: 0.55 },
        0.3
      )
      .add(() => {
        applyPhaseUi(0.12, 0);
      }, 0.35)
      .add(() => {
        applyPhaseUi(0, 0);
        if (portraitRing) portraitRing.classList.remove("is-lit");
      }, 0.7);
  }

  const interactiveObserver = new MutationObserver(() => {
    const nowInteractive = isInteractive();
    syncBodyScrollLock();

    // Al salir del fullscreen (vuelve el hero) → limpiar con animación
    if (wasInteractive && !nowInteractive) {
      resetBuildSequence();
    }

    // Si vuelves a entrar mientras limpia, corta el teardown y deja el build listo
    if (!wasInteractive && nowInteractive) {
      const wasTearingDown = Boolean(teardownTl);
      killTeardown();
      if (wasTearingDown) {
        finishResetToStart();
      }
    }

    wasInteractive = nowInteractive;
  });
  interactiveObserver.observe(macWindow, { attributes: true, attributeFilter: ["class"] });

  phasePills.forEach((pill) => {
    pill.addEventListener("click", () => {
      const idx = parseInt(pill.getAttribute("data-phase"), 10);
      if (Number.isNaN(idx)) return;
      setBuildProgress(PHASE_TARGETS[idx]);
      macBody.scrollTop = 0;
    });
  });

  applyPhaseUi(0, 0);
  syncBodyScrollLock();

  function refresh() {
    syncBodyScrollLock();
    if (buildTl.progress() >= 1) applyPhaseUi(1, readingRatio());
  }

  function kill() {
    cancelWheelSmooth();
    macWindow.removeEventListener("wheel", onWheel, { capture: true });
    interactiveObserver.disconnect();
    killTeardown();
    buildTl.kill();
  }

  function getBuildProgress() {
    return buildTl.progress();
  }

  return {
    refresh,
    kill,
    timeline: buildTl,
    setBuildProgress,
    getBuildProgress,
    cancelWheelSmooth,
  };
}
