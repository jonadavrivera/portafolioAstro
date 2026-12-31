/**
 * Persistencia de sección activa en Home durante recargas (sin modificar window.location.hash).
 * - Registra en sessionStorage la sección visible actual.
 * - Si un proyecto está abierto en el modal (#project-case), guarda "proyectos" para que
 *   al recargar permanezca en la sección de proyectos con el modal cerrado.
 * - Al recargar la página, restaura de forma inmediata la sección correspondiente.
 */

import { getMacSectionScrollTop } from "./navigation.js";

const STORAGE_KEY = "portfolio-active-section-v1";

const INNER_SECTIONS = [
  "experiencia",
  "proyectos",
  "mas-proyectos",
  "tecnologias",
  "proceso",
  "formacion",
  "cierre",
];

const VALID_SECTIONS = new Set(["inicio", "sobre-mi", ...INNER_SECTIONS]);

function isReloadOrHistoryRestore() {
  try {
    const entries = window.performance?.getEntriesByType?.("navigation");
    if (entries && entries.length > 0) {
      const navType = entries[0].type;
      return navType === "reload" || navType === "back_forward";
    }
    const legacyType = window.performance?.navigation?.type;
    return legacyType === 1 || legacyType === 2;
  } catch {
    return false;
  }
}

function readSavedState() {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.section !== "string" || !VALID_SECTIONS.has(parsed.section)) {
      return null;
    }
    return {
      section: parsed.section,
      aboutBuilt: Boolean(parsed.aboutBuilt),
      heroScrollY: Math.max(0, Number(parsed.heroScrollY) || 0),
    };
  } catch {
    return null;
  }
}

function writeSavedState(state) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // sessionStorage puede no estar disponible en modos privados estrictos.
  }
}

export function detectCurrentHomeState() {
  const macWindow = document.getElementById("mac-window");
  const macBody = document.getElementById("mac-body");
  const caseModal = document.getElementById("project-case");

  const isCaseOpen =
    Boolean(macWindow?.classList.contains("is-case-open")) ||
    Boolean(caseModal && !caseModal.hidden);

  if (isCaseOpen) {
    return {
      section: "proyectos",
      aboutBuilt: true,
      heroScrollY: 0,
    };
  }

  if (!macWindow || !macWindow.classList.contains("is-interactive") || !macBody) {
    return {
      section: "inicio",
      aboutBuilt: false,
      heroScrollY: Math.max(0, Math.round(window.scrollY || 0)),
    };
  }

  const maxScroll = Math.max(0, macBody.scrollHeight - macBody.clientHeight);
  if (maxScroll > 16 && macBody.scrollTop >= maxScroll - 20 && document.getElementById("cierre")) {
    return {
      section: "cierre",
      aboutBuilt: true,
      heroScrollY: 0,
    };
  }

  const bodyRect = macBody.getBoundingClientRect();
  const triggerLine = bodyRect.top + bodyRect.height * 0.52;

  let current = "sobre-mi";
  for (const id of INNER_SECTIONS) {
    const el = document.getElementById(id);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    if (rect.top <= triggerLine) {
      current = id;
    }
  }

  const buildProgress = window.__aboutBuilder?.getBuildProgress?.() ?? 1;
  return {
    section: current,
    aboutBuilt: current !== "sobre-mi" || buildProgress >= 0.2,
    heroScrollY: 0,
  };
}

export function createSectionPersistence() {
  const shouldRestore = isReloadOrHistoryRestore();
  const saved = shouldRestore ? readSavedState() : null;
  const restoringInner = Boolean(saved && saved.section !== "inicio");

  if (saved && "scrollRestoration" in window.history) {
    window.history.scrollRestoration = "manual";
  }

  if (restoringInner) {
    window.__restoringPortfolioSection = true;
  }

  return {
    hasRestoreTarget: Boolean(saved),

    beforeInteractions() {
      if (!saved) return;

      if (saved.section === "inicio") {
        const pageEnd = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        const targetY = Math.min(saved.heroScrollY, Math.floor(pageEnd * 0.92));
        window.scrollTo(0, targetY);
        window.__portfolioLenis?.scrollTo?.(targetY, { immediate: true, force: true });
        return;
      }

      window.__coreHero?.jumpToMacWindow?.();
    },

    afterInteractions() {
      if (!saved) {
        this.startTracking();
        return;
      }

      if (saved.section === "inicio") {
        window.__restoringPortfolioSection = false;
        this.startTracking();
        return;
      }

      const macBody = document.getElementById("mac-body");
      let userInteracted = false;

      const cancelOnUserInput = () => {
        userInteracted = true;
      };
      window.addEventListener("wheel", cancelOnUserInput, { passive: true, once: true });
      window.addEventListener("touchstart", cancelOnUserInput, { passive: true, once: true });
      window.addEventListener("keydown", cancelOnUserInput, { passive: true, once: true });

      const applyAlignment = () => {
        window.__coreHero?.jumpToMacWindow?.();
        window.__aboutBuilder?.setBuildProgress?.(1);
        if (macBody) {
          macBody.classList.remove("is-scroll-locked");
        }
        if (window.ScrollTrigger) {
          window.ScrollTrigger.refresh();
          window.__coreHero?.syncScrubEnd?.();
        }
        if (!macBody) return;

        const targetTop =
          saved.section === "sobre-mi" ? 0 : getMacSectionScrollTop(`#${saved.section}`);
        window.__aboutBuilder?.cancelWheelSmooth?.();
        macBody.scrollTop = targetTop;
        macBody.dispatchEvent(new Event("scroll"));
        if (window.ScrollTrigger) {
          window.ScrollTrigger.update();
        }
      };

      applyAlignment();

      requestAnimationFrame(() => {
        if (!userInteracted) applyAlignment();
      });

      window.setTimeout(() => {
        if (!userInteracted) applyAlignment();
        window.removeEventListener("wheel", cancelOnUserInput);
        window.removeEventListener("touchstart", cancelOnUserInput);
        window.removeEventListener("keydown", cancelOnUserInput);
        window.__restoringPortfolioSection = false;
        this.startTracking();
      }, 150);
    },

    startTracking() {
      const macWindow = document.getElementById("mac-window");
      const macBody = document.getElementById("mac-body");
      const caseModal = document.getElementById("project-case");

      let saveRaf = 0;
      const persistNow = () => {
        saveRaf = 0;
        if (window.__restoringPortfolioSection) return;
        writeSavedState(detectCurrentHomeState());
      };

      const schedulePersist = () => {
        if (window.__restoringPortfolioSection || saveRaf) return;
        saveRaf = requestAnimationFrame(persistNow);
      };

      window.addEventListener("scroll", schedulePersist, { passive: true });
      macBody?.addEventListener("scroll", schedulePersist, { passive: true });

      if (macWindow) {
        const winObserver = new MutationObserver(schedulePersist);
        winObserver.observe(macWindow, { attributes: true, attributeFilter: ["class"] });
      }

      if (macBody) {
        const bodyObserver = new MutationObserver(schedulePersist);
        bodyObserver.observe(macBody, { attributes: true, attributeFilter: ["class", "data-route"] });
      }

      if (caseModal) {
        const modalObserver = new MutationObserver(schedulePersist);
        modalObserver.observe(caseModal, { attributes: true, attributeFilter: ["hidden", "class"] });
      }

      window.addEventListener("pagehide", persistNow);
      window.addEventListener("beforeunload", persistNow);

      persistNow();
    },
  };
}
