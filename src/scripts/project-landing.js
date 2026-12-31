import { gsap } from "gsap";
import { initNavigation } from "./navigation.js";
import { initContactDialog } from "./contact-dialog.js";

/**
 * Inicializa animaciones GSAP de alto rendimiento (sin secuestrar el scroll nativo),
 * barra de progreso de trayectoria, lightbox nativo <dialog>, copia de código
 * y anclas internas sobre cualquier contenedor `.pj-scope`
 * (tanto en rutas standalone /proyectos/[slug] como dentro del modal en el Home).
 */
export function initProjectScope(scope, options = {}) {
  if (!scope) return { kill() {} };

  const scroller = options.scroller || null;
  const dialog = options.dialog || document.getElementById("pj-lightbox");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const template = scope.dataset.template || "editorial";
  const cleanups = [];

  // Smooth anchor scrolling inside scope (native, zero scroll-hijacking)
  scope.querySelectorAll("[data-pj-anchor]").forEach((anchor) => {
    const onClick = (event) => {
      const targetId = anchor.getAttribute("href");
      if (!targetId || !targetId.startsWith("#")) return;
      const target = scope.querySelector(targetId) || document.querySelector(targetId);
      if (!target) return;
      event.preventDefault();
      if (scroller) {
        const top =
          scroller.scrollTop +
          target.getBoundingClientRect().top -
          scroller.getBoundingClientRect().top -
          24;
        scroller.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? "auto" : "smooth" });
      } else {
        const top = window.scrollY + target.getBoundingClientRect().top - 84;
        window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? "auto" : "smooth" });
      }
    };
    anchor.addEventListener("click", onClick);
    cleanups.push(() => anchor.removeEventListener("click", onClick));
  });

  // GSAP Hero Entrance + IntersectionObserver Reveals (zero global ScrollTrigger overhead)
  const ctx = gsap.context(() => {
    if (reduceMotion) {
      const line = scope.querySelector("[data-journey-line]");
      if (line) line.style.transform = "scaleY(1)";
      return;
    }

    const heroItems = scope.querySelectorAll("[data-hero-anim]");
    const heroVisual = scope.querySelector("[data-hero-visual]");

    const heroTl = gsap.timeline({ defaults: { ease: "power3.out" } });
    if (heroItems.length) {
      heroTl.from(heroItems, {
        y: template === "blueprint" ? 12 : 18,
        opacity: 0,
        duration: 0.55,
        stagger: 0.05,
        clearProps: "transform,opacity",
      });
    }

    if (heroVisual) {
      heroTl.from(
        heroVisual,
        {
          y: 20,
          opacity: 0,
          duration: 0.62,
          clearProps: "transform,opacity",
        },
        "-=0.35",
      );
    }
  }, scope);

  if (!reduceMotion && "IntersectionObserver" in window) {
    const scrollRoot = scroller || null;
    const isBelowFold = (el) => {
      const rootBottom = scrollRoot
        ? scrollRoot.getBoundingClientRect().bottom
        : window.innerHeight;
      return el.getBoundingClientRect().top > rootBottom * 0.96;
    };

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const target = entry.target;
          revealObserver.unobserve(target);

          if (target.hasAttribute("data-stagger-group")) {
            const items = target.querySelectorAll("[data-stagger-item]");
            gsap.to(items, {
              y: 0,
              opacity: 1,
              duration: 0.5,
              stagger: 0.05,
              ease: "power3.out",
              overwrite: true,
              clearProps: "transform,opacity",
            });
          } else {
            gsap.to(target, {
              x: 0,
              y: 0,
              opacity: 1,
              duration: 0.52,
              ease: "power3.out",
              overwrite: true,
              clearProps: "transform,opacity",
            });
          }
        });
      },
      { root: scrollRoot, rootMargin: "0px 0px -4% 0px", threshold: 0.02 },
    );

    scope.querySelectorAll("[data-reveal]").forEach((node) => {
      if (!isBelowFold(node)) return;
      gsap.set(node, { y: 18, opacity: 0 });
      revealObserver.observe(node);
    });

    scope.querySelectorAll("[data-stagger-group]").forEach((group) => {
      if (!isBelowFold(group)) return;
      const items = group.querySelectorAll("[data-stagger-item]");
      if (!items.length) return;
      gsap.set(items, { y: 18, opacity: 0 });
      revealObserver.observe(group);
    });

    scope.querySelectorAll("[data-journey-step]").forEach((step) => {
      if (!isBelowFold(step)) return;
      gsap.set(step, { y: 18, opacity: 0 });
      revealObserver.observe(step);
    });

    cleanups.push(() => revealObserver.disconnect());
  }

  // Lightweight rAF-throttled scroll handler for timeline progress spine (compositor-only scaleY)
  const journeyContainer = scope.querySelector("[data-journey-container]");
  const journeyLine = scope.querySelector("[data-journey-line]");
  if (journeyContainer && journeyLine) {
    if (reduceMotion) {
      journeyLine.style.transform = "scaleY(1)";
    } else {
      let rafPending = false;
      const updateJourneyLine = () => {
        rafPending = false;
        const viewTop = scroller ? scroller.getBoundingClientRect().top : 0;
        const viewHeight = scroller ? scroller.clientHeight : window.innerHeight;
        const rect = journeyContainer.getBoundingClientRect();
        const start = viewTop + viewHeight * 0.72;
        const progress = Math.min(1, Math.max(0, (start - rect.top) / Math.max(1, rect.height)));
        journeyLine.style.transform = `scaleY(${progress})`;
      };
      const onScroll = () => {
        if (rafPending) return;
        rafPending = true;
        requestAnimationFrame(updateJourneyLine);
      };
      const scrollTarget = scroller || window;
      updateJourneyLine();
      scrollTarget.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll, { passive: true });
      cleanups.push(() => {
        scrollTarget.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
      });
    }
  }

  // Lightweight rAF-throttled ambient pointer light over the grid (GPU transform only)
  const spotlight = scope.querySelector("[data-grid-spotlight]");
  if (spotlight && !reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    let spotRaf = 0;
    let spotX = 0;
    let spotY = 0;
    const isEmbedded = Boolean(scroller);
    const pointerTarget = scroller || window;

    const paintSpot = () => {
      spotRaf = 0;
      spotlight.style.transform = `translate3d(${spotX}px, ${spotY}px, 0)`;
      if (!spotlight.classList.contains("is-visible")) {
        spotlight.classList.add("is-visible");
      }
    };

    const onPointerMove = (event) => {
      if (isEmbedded && scroller) {
        const rect = scroller.getBoundingClientRect();
        spotX = event.clientX - rect.left;
        spotY = event.clientY - rect.top + scroller.scrollTop;
      } else {
        spotX = event.clientX;
        spotY = event.clientY;
      }
      if (!spotRaf) spotRaf = requestAnimationFrame(paintSpot);
    };

    const onPointerLeave = () => {
      spotlight.classList.remove("is-visible");
    };

    pointerTarget.addEventListener("pointermove", onPointerMove, { passive: true });
    (scroller || document.documentElement).addEventListener("pointerleave", onPointerLeave, { passive: true });
    cleanups.push(() => {
      if (spotRaf) cancelAnimationFrame(spotRaf);
      pointerTarget.removeEventListener("pointermove", onPointerMove);
      (scroller || document.documentElement).removeEventListener("pointerleave", onPointerLeave);
    });
  }

  // Native HTML5 <dialog> Lightbox
  const triggers = Array.from(scope.querySelectorAll("[data-lightbox-src]"));
  if (dialog instanceof HTMLDialogElement && triggers.length) {
    const imgEl = dialog.querySelector("[data-lightbox-img]");
    const captionEl = dialog.querySelector("[data-lightbox-caption-el]");
    const counterEl = dialog.querySelector("[data-lightbox-counter]");
    const prevBtn = dialog.querySelector("[data-lightbox-prev]");
    const nextBtn = dialog.querySelector("[data-lightbox-next]");

    const slides = triggers.map((node) => ({
      src: node.dataset.lightboxSrc || "",
      alt: node.dataset.lightboxAlt || "",
      caption: node.dataset.lightboxCaption || "",
    }));

    let currentIndex = 0;

    const paintSlide = (index) => {
      currentIndex = (index + slides.length) % slides.length;
      const slide = slides[currentIndex];
      if (imgEl) {
        imgEl.src = slide.src;
        imgEl.alt = slide.alt;
      }
      if (captionEl) {
        captionEl.textContent = slide.caption || slide.alt;
        captionEl.hidden = !(slide.caption || slide.alt);
      }
      if (counterEl) {
        counterEl.textContent = `${currentIndex + 1} / ${slides.length}`;
      }
      if (prevBtn) prevBtn.disabled = slides.length <= 1;
      if (nextBtn) nextBtn.disabled = slides.length <= 1;
    };

    const onPrev = () => paintSlide(currentIndex - 1);
    const onNext = () => paintSlide(currentIndex + 1);
    const onDialogKey = (event) => {
      if (event.key === "ArrowLeft" && slides.length > 1) {
        event.preventDefault();
        paintSlide(currentIndex - 1);
      } else if (event.key === "ArrowRight" && slides.length > 1) {
        event.preventDefault();
        paintSlide(currentIndex + 1);
      }
    };
    const onBackdrop = (event) => {
      if (event.target === dialog) dialog.close();
    };

    triggers.forEach((node, index) => {
      const onOpen = () => {
        paintSlide(index);
        dialog.showModal();
      };
      node.addEventListener("click", onOpen);
      cleanups.push(() => node.removeEventListener("click", onOpen));
    });

    prevBtn?.addEventListener("click", onPrev);
    nextBtn?.addEventListener("click", onNext);
    dialog.addEventListener("keydown", onDialogKey);
    dialog.addEventListener("click", onBackdrop);

    cleanups.push(() => {
      prevBtn?.removeEventListener("click", onPrev);
      nextBtn?.removeEventListener("click", onNext);
      dialog.removeEventListener("keydown", onDialogKey);
      dialog.removeEventListener("click", onBackdrop);
    });
  }

  // Copy code snippets
  scope.querySelectorAll("[data-copy-code]").forEach((btn) => {
    const onCopy = async () => {
      const code = btn.closest(".pj-code-block")?.querySelector("code")?.textContent || "";
      if (!code) return;
      try {
        await navigator.clipboard.writeText(code);
        const original = btn.textContent;
        btn.textContent = "Copiado ✓";
        window.setTimeout(() => {
          btn.textContent = original || "Copiar";
        }, 1800);
      } catch {
        btn.textContent = "Error";
      }
    };
    btn.addEventListener("click", onCopy);
    cleanups.push(() => btn.removeEventListener("click", onCopy));
  });

  // Multi-project explorer filtering & overflow toggle inside project detail
  const moreSection = scope.querySelector("[data-more-projects]");
  if (moreSection) {
    const moreFilterBtns = Array.from(moreSection.querySelectorAll("[data-more-filter]"));
    const moreCards = Array.from(moreSection.querySelectorAll("[data-more-card]"));
    const expandBtn = moreSection.querySelector("[data-more-expand]");
    const expandWrap = moreSection.querySelector("[data-more-expand-wrap]");
    let currentMoreFilter = "todos";
    let expandedAll = false;

    const applyMoreState = (animate = false) => {
      const shown = [];
      moreCards.forEach((card) => {
        const matchesFilter =
          currentMoreFilter === "todos" || card.dataset.moreCard === currentMoreFilter;
        const hiddenByLimit =
          currentMoreFilter === "todos" &&
          !expandedAll &&
          card.dataset.moreOverflow === "true";
        const visible = matchesFilter && !hiddenByLimit;
        card.hidden = !visible;
        if (visible) shown.push(card);
      });

      if (expandWrap && expandBtn) {
        expandWrap.hidden = currentMoreFilter !== "todos";
        const total = expandBtn.dataset.totalCount || String(moreCards.length);
        expandBtn.setAttribute("aria-expanded", String(expandedAll));
        expandBtn.textContent = expandedAll
          ? "Mostrar menos proyectos"
          : `Mostrar los ${total} proyectos`;
      }

      if (animate && !reduceMotion && shown.length) {
        gsap.fromTo(
          shown,
          { y: 10, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.34,
            stagger: 0.04,
            ease: "power2.out",
            clearProps: "transform,opacity",
          },
        );
      }
    };

    moreFilterBtns.forEach((btn) => {
      const onFilter = () => {
        const nextFilter = btn.dataset.moreFilter || "todos";
        if (nextFilter === currentMoreFilter) return;
        currentMoreFilter = nextFilter;
        moreFilterBtns.forEach((item) => {
          const active = item === btn;
          item.classList.toggle("is-active", active);
          item.setAttribute("aria-pressed", String(active));
        });
        applyMoreState(true);
      };
      btn.addEventListener("click", onFilter);
      cleanups.push(() => btn.removeEventListener("click", onFilter));
    });

    if (expandBtn) {
      const onExpand = () => {
        expandedAll = !expandedAll;
        applyMoreState(true);
      };
      expandBtn.addEventListener("click", onExpand);
      cleanups.push(() => expandBtn.removeEventListener("click", onExpand));
    }
  }

  // Archive category filtering (/proyectos)
  const filterButtons = Array.from(scope.querySelectorAll("[data-archive-filter]"));
  const archiveCards = Array.from(scope.querySelectorAll("[data-archive-card]"));
  const emptyMsg = scope.querySelector("[data-archive-empty]");
  if (filterButtons.length && archiveCards.length) {
    filterButtons.forEach((btn) => {
      const onFilter = () => {
        const filter = btn.dataset.archiveFilter || "todos";
        filterButtons.forEach((item) => {
          const active = item === btn;
          item.classList.toggle("is-active", active);
          item.setAttribute("aria-pressed", String(active));
        });

        let visibleCount = 0;
        const shown = [];
        archiveCards.forEach((card) => {
          const match = filter === "todos" || card.dataset.archiveCard === filter;
          card.hidden = !match;
          if (match) {
            visibleCount++;
            shown.push(card);
          }
        });

        if (emptyMsg) emptyMsg.hidden = visibleCount > 0;
        if (!reduceMotion && shown.length) {
          gsap.fromTo(
            shown,
            { y: 12, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.36,
              stagger: 0.04,
              ease: "power2.out",
              clearProps: "transform,opacity",
            },
          );
        }
      };
      btn.addEventListener("click", onFilter);
      cleanups.push(() => btn.removeEventListener("click", onFilter));
    });
  }

  return {
    kill() {
      ctx.revert();
      cleanups.forEach((fn) => fn());
    },
  };
}

function initStandalonePage() {
  if (!document.body.classList.contains("pj-page")) return;

  window.gsap = gsap;

  // Lightweight rAF-throttled reading progress bar (native compositor scrolling)
  const progressBar = document.querySelector("[data-reading-progress]");
  if (progressBar) {
    let rafPending = false;
    const updateProgress = () => {
      rafPending = false;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / max));
      progressBar.style.transform = `scaleX(${ratio})`;
    };
    const onScroll = () => {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(updateProgress);
    };
    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
  }

  // Active section spy
  const sectionLinks = Array.from(document.querySelectorAll("[data-section-link]"));
  if (sectionLinks.length) {
    const sections = sectionLinks
      .map((link) => document.getElementById(link.dataset.sectionLink || ""))
      .filter(Boolean);

    const setActive = (id) => {
      sectionLinks.forEach((link) => {
        link.classList.toggle("is-active", link.dataset.sectionLink === id);
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) {
          setActive(visible[0].target.id);
        }
      },
      { rootMargin: "-22% 0px -60% 0px", threshold: 0.01 },
    );

    sections.forEach((section) => observer.observe(section));
  }

  const yearEl = document.querySelector("[data-current-year]");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  const scope = document.querySelector("[data-project-scope]");
  if (scope) {
    initProjectScope(scope);
  }

  initNavigation();
  initContactDialog();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initStandalonePage);
} else {
  initStandalonePage();
}
