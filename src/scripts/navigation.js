/**
 * Menú terminal fijo: abre/cierra con GSAP y navega a las secciones
 * del portafolio, incluso cuando viven dentro de #mac-body.
 */

const CLOSED_SIZE = 52;
const DEFAULT_ROUTE = "portfolio";

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function waitFor(predicate, timeout = 2800) {
  return new Promise((resolve) => {
    const start = performance.now();
    const tick = () => {
      if (predicate() || performance.now() - start >= timeout) {
        resolve();
        return;
      }
      requestAnimationFrame(tick);
    };
    tick();
  });
}

function scrollPageTo(target, duration = 1.15) {
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    const lenis = window.__portfolioLenis;
    if (lenis && typeof lenis.scrollTo === "function") {
      lenis.scrollTo(target, { duration, onComplete: done });
      window.setTimeout(done, duration * 1000 + 240);
      return;
    }

    window.scrollTo({ top: target, behavior: "smooth" });
    window.setTimeout(done, duration * 1000);
  });
}

export function getMacSectionScrollTop(selector) {
  const macBody = document.getElementById("mac-body");
  if (!macBody) return 0;

  if (!selector || selector === "#sobre-mi" || selector === "#inicio") {
    return 0;
  }

  const target = document.querySelector(selector);
  if (!target || !macBody.contains(target)) return 0;

  const bodyRect = macBody.getBoundingClientRect();
  const targetRect = target.getBoundingClientRect();
  const offset = selector === "#proyectos" ? 0 : 24;
  const rawTop = macBody.scrollTop + (targetRect.top - bodyRect.top) - offset;
  const maxTop = Math.max(0, macBody.scrollHeight - macBody.clientHeight);
  return Math.max(0, Math.min(maxTop, rawTop));
}

function scrollMacTo(selector) {
  const gsap = window.gsap;
  const ScrollToPlugin = window.ScrollToPlugin;
  const macBody = document.getElementById("mac-body");
  if (!macBody) return;

  window.__aboutBuilder?.cancelWheelSmooth?.();

  if (selector === "#sobre-mi" || selector === "#inicio") {
    if (gsap && ScrollToPlugin) {
      gsap.registerPlugin(ScrollToPlugin);
      gsap.to(macBody, {
        duration: 0.95,
        ease: "power3.inOut",
        scrollTo: { y: 0, autoKill: true },
      });
    } else {
      macBody.scrollTo({ top: 0, behavior: "smooth" });
    }
    return;
  }

  const target = document.querySelector(selector);
  if (!target || !macBody.contains(target)) return;

  const nextTop = getMacSectionScrollTop(selector);

  if (gsap && ScrollToPlugin) {
    gsap.registerPlugin(ScrollToPlugin);
    gsap.to(macBody, {
      duration: 0.95,
      ease: "power3.inOut",
      scrollTo: { y: nextTop, autoKill: true },
    });
  } else {
    macBody.scrollTo({ top: nextTop, behavior: "smooth" });
  }
}

async function goHome() {
  const macBody = document.getElementById("mac-body");
  if (macBody) macBody.scrollTop = 0;
  await scrollPageTo(0, 1.05);
}

async function goToSection(hash) {
  if (!hash || hash === "#" || hash === "#inicio") {
    await goHome();
    return;
  }

  const macWindow = document.getElementById("mac-window");
  const pageEnd = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

  if (!macWindow?.classList.contains("is-interactive")) {
    await scrollPageTo(pageEnd);
    await waitFor(() => macWindow?.classList.contains("is-interactive"));
    await wait(80);
  }

  const builder = window.__aboutBuilder;
  if (builder && typeof builder.setBuildProgress === "function") {
    builder.setBuildProgress(1);
  }

  const macBody = document.getElementById("mac-body");
  if (macBody) macBody.classList.remove("is-scroll-locked");

  await wait(60);
  scrollMacTo(hash);
}

export { goToSection };

export function initNavigation() {
  const gsap = window.gsap;
  const nav = document.querySelector('nav[aria-label="Main navigation"]');
  if (!nav || !gsap) return;

  const backdrop = nav.querySelector(".term-backdrop");
  const pill = nav.querySelector(".term-pill");
  const pillLeft = nav.querySelector(".term-pill__left");
  const pathLink = nav.querySelector(".term-path");
  const routeEl = nav.querySelector(".term-path__route");
  const kbdEsc = nav.querySelector(".term-kbd");
  const toggleBtn = nav.querySelector(".term-toggle");
  const topLine = nav.querySelector(".term-burger__line--top");
  const bottomLine = nav.querySelector(".term-burger__line--bottom");
  const card = nav.querySelector(".term-card");
  const cardInner = nav.querySelector(".term-card__inner");
  const list = nav.querySelector(".term-list");
  const animItems = nav.querySelectorAll(".term-card__header, .term-item, .term-social, .term-cta-wrap");
  const navLinks = Array.from(nav.querySelectorAll(".term-link, .term-social__btn, .term-cta"));

  if (!backdrop || !pill || !pillLeft || !pathLink || !routeEl || !toggleBtn || !card || !cardInner || !list) {
    return;
  }

  const isStandalone = nav.dataset.navMode === "standalone";
  const defaultRoute = nav.dataset.defaultRoute || DEFAULT_ROUTE;

  let isOpen = false;
  let activeIndex = -1;
  let activeTl = null;

  const getOpenWidth = () => Math.min(430, window.innerWidth - 24);
  const getOpenHeight = () => {
    const wasOpen = card.classList.contains("is-open");
    if (wasOpen) card.classList.remove("is-open");
    const contentHeight = cardInner.offsetHeight;
    if (wasOpen) card.classList.add("is-open");
    return Math.min(contentHeight, window.innerHeight - 96);
  };

  const getLenis = () => window.__portfolioLenis;

  const lockPageScroll = () => {
    document.documentElement.classList.add("is-menu-open");
    document.body.classList.add("is-menu-open");
    const lenis = getLenis();
    if (lenis && typeof lenis.stop === "function") lenis.stop();
  };

  const unlockPageScroll = () => {
    document.documentElement.classList.remove("is-menu-open");
    document.body.classList.remove("is-menu-open");
    const lenis = getLenis();
    if (lenis && typeof lenis.start === "function") lenis.start();
  };

  const scrollActiveIntoView = () => {
    const link = navLinks[activeIndex];
    if (!link || !list.contains(link)) return;
    link.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  const wheelDelta = (event) => {
    if (event.deltaMode === 1) return event.deltaY * 16;
    if (event.deltaMode === 2) return event.deltaY * list.clientHeight;
    return event.deltaY;
  };

  const scrollListBy = (deltaY) => {
    if (list.scrollHeight <= list.clientHeight + 1) return;
    list.scrollTop += deltaY;
  };

  const setActiveLink = (index) => {
    navLinks.forEach((link, i) => link.classList.toggle("is-active", i === index));
    activeIndex = index;
    if (index >= 0 && navLinks[index]?.dataset.route) {
      routeEl.textContent = navLinks[index].dataset.route;
    } else {
      routeEl.textContent = defaultRoute;
    }
    if (index >= 0) scrollActiveIntoView();
  };

  const openMenu = () => {
    if (activeTl) activeTl.kill();
    isOpen = true;
    setActiveLink(-1);
    list.scrollTop = 0;
    lockPageScroll();

    const targetWidth = getOpenWidth();
    const targetHeight = getOpenHeight();

    toggleBtn.setAttribute("aria-expanded", "true");
    toggleBtn.setAttribute("aria-label", "Cerrar menú");
    card.setAttribute("aria-hidden", "false");
    card.classList.add("is-open");
    pill.classList.add("is-open");
    pathLink.setAttribute("tabindex", "0");

    gsap.set([backdrop, card, pillLeft], { pointerEvents: "auto" });
    gsap.set(card, { width: targetWidth, scale: 0.96, y: -6 });
    gsap.set(animItems, { opacity: 0, y: 10 });

    activeTl = gsap.timeline();

    activeTl
      .to(backdrop, { opacity: 1, duration: 0.35, ease: "power2.out" }, 0)
      .to(pill, { width: targetWidth, duration: 0.55, ease: "expo.inOut" }, 0)
      .to(topLine, { y: 2.75, rotate: 45, duration: 0.35, ease: "power3.inOut" }, 0.05)
      .to(bottomLine, { y: -2.75, rotate: -45, duration: 0.35, ease: "power3.inOut" }, 0.05)
      .fromTo(
        pillLeft,
        { opacity: 0, x: -12 },
        { opacity: 1, x: 0, duration: 0.36, ease: "power3.out" },
        0.22
      )
      .to(kbdEsc, { opacity: 1, duration: 0.25, ease: "power2.out" }, 0.28)
      .to(
        card,
        {
          height: targetHeight,
          opacity: 1,
          scale: 1,
          y: 0,
          duration: 0.5,
          ease: "expo.out",
        },
        0.2
      )
      .to(
        animItems,
        {
          opacity: 1,
          y: 0,
          duration: 0.34,
          stagger: 0.04,
          ease: "power3.out",
        },
        0.28
      );
  };

  const closeMenu = () => {
    if (activeTl) activeTl.kill();
    isOpen = false;
    setActiveLink(-1);
    unlockPageScroll();

    toggleBtn.setAttribute("aria-expanded", "false");
    toggleBtn.setAttribute("aria-label", "Abrir menú de navegación (Ctrl + K)");
    card.setAttribute("aria-hidden", "true");
    card.classList.remove("is-open");
    pill.classList.remove("is-open");
    pathLink.setAttribute("tabindex", "-1");

    activeTl = gsap.timeline({
      onComplete: () => {
        gsap.set([backdrop, card, pillLeft], { pointerEvents: "none" });
      },
    });

    activeTl
      .to(animItems, { opacity: 0, y: -6, duration: 0.18, stagger: 0.02, ease: "power2.in" }, 0)
      .to(card, { height: 0, opacity: 0, scale: 0.96, y: -6, duration: 0.34, ease: "power3.inOut" }, 0.05)
      .to([pillLeft, kbdEsc], { opacity: 0, duration: 0.2, ease: "power2.in" }, 0.05)
      .to([topLine, bottomLine], { y: 0, rotate: 0, duration: 0.3, ease: "power3.inOut" }, 0.12)
      .to(pill, { width: CLOSED_SIZE, duration: 0.46, ease: "expo.inOut" }, 0.12)
      .to(backdrop, { opacity: 0, duration: 0.3, ease: "power2.out" }, 0.12);
  };

  toggleBtn.addEventListener("click", () => (isOpen ? closeMenu() : openMenu()));
  backdrop.addEventListener("click", () => isOpen && closeMenu());

  pathLink.addEventListener("click", (event) => {
    if (isStandalone) {
      if (isOpen) closeMenu();
      return;
    }
    event.preventDefault();
    if (isOpen) closeMenu();
    goHome();
  });

  navLinks.forEach((link, idx) => {
    link.addEventListener("mouseenter", () => setActiveLink(idx));
    link.addEventListener("mouseleave", () => setActiveLink(-1));
    link.addEventListener("click", (event) => {
      const href = link.getAttribute("href");
      if (link.hasAttribute("data-contact-open")) {
        event.preventDefault();
        if (isOpen) closeMenu();
        return;
      }
      if (href && href.startsWith("#")) {
        event.preventDefault();
        if (isOpen) closeMenu();
        goToSection(href);
      } else if (isOpen) {
        closeMenu();
      }
    });
  });

  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      isOpen ? closeMenu() : openMenu();
      return;
    }

    if (!isOpen) return;

    if (e.key === "Escape") {
      closeMenu();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveLink((activeIndex + 1) % navLinks.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveLink((activeIndex - 1 + navLinks.length) % navLinks.length);
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      navLinks[activeIndex].click();
    }
  });

  const containMenuWheel = (event) => {
    if (!isOpen) return;
    event.preventDefault();
    scrollListBy(wheelDelta(event));
  };

  card.addEventListener("wheel", containMenuWheel, { passive: false });
  backdrop.addEventListener("wheel", containMenuWheel, { passive: false });

  window.addEventListener("resize", () => {
    if (!isOpen) return;
    const w = getOpenWidth();
    gsap.set([pill, card], { width: w });
    gsap.set(card, { height: getOpenHeight() });
  });
}
