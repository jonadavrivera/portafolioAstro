/**
 * PROJECTS ASCENT — el scroll interno selecciona cada deploy.
 * El escenario queda fijo; las tarjetas avanzan por un lado.
 * GSAP + ScrollTrigger mueven el pase; Three.js sostiene los anillos de crecimiento.
 */
import "./three-lite.js";
import { resolveTech, techMonogram } from "../utils/tech-lookup.ts";
import { initProjectScope } from "./project-landing.js";

const ABOUT_URL = "jonadavrivera.com/sobre-mi";
const PROJECTS_URL = "jonadavrivera.com/proyectos";

export function isInspectingProjects() {
  const macWindow = document.getElementById("mac-window");
  const macBody = document.getElementById("mac-body");
  const section = document.getElementById("proyectos");

  if (!macWindow || !macBody || !section) return false;
  if (!macWindow.classList.contains("is-interactive")) return false;

  const bodyRect = macBody.getBoundingClientRect();
  const sectionRect = section.getBoundingClientRect();
  const next = document.getElementById("tecnologias");
  if (next) {
    const nextRect = next.getBoundingClientRect();
    if (nextRect.top <= bodyRect.top + bodyRect.height * 0.58) return false;
  }
  const remaining = document.getElementById("mas-proyectos");
  const bottom = remaining ? remaining.getBoundingClientRect().bottom : sectionRect.bottom;
  return (
    sectionRect.top <= bodyRect.top + bodyRect.height * 0.58 &&
    bottom > bodyRect.top + 48
  );
}

export function syncProjectsChrome() {
  const urlPath = document.getElementById("browser-url-path");
  const macBody = document.getElementById("mac-body");
  const inspecting = isInspectingProjects();

  if (macBody) {
    if (inspecting) macBody.dataset.route = "proyectos";
    else if (macBody.dataset.route === "proyectos") delete macBody.dataset.route;
  }

  if (inspecting && urlPath) {
    urlPath.textContent = PROJECTS_URL;
  } else if (urlPath && urlPath.textContent === PROJECTS_URL) {
    urlPath.textContent = ABOUT_URL;
  }

  return inspecting;
}

function initProjectsScene(canvas, section) {
  const THREE = window.THREE;
  if (!THREE || !canvas || !section) return null;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      powerPreference: "default",
    });
  } catch (error) {
    return null;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x06070a, 0.045);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
  camera.position.set(0, 0.4, 9.4);
  camera.lookAt(0, 0.2, 0);

  const world = new THREE.Group();
  scene.add(world);

  const rings = [];
  for (let i = 0; i < 6; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.15 + i * 0.62, 0.012, 8, 80),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.16 + i * 0.03,
        depthWrite: false,
      })
    );
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = -1.8 + i * 0.55;
    world.add(ring);
    rings.push(ring);
  }

  const helixCount = window.innerWidth < 768 ? 48 : 80;
  const helixPos = new Float32Array(helixCount * 3);
  for (let i = 0; i < helixCount; i++) {
    const t = i / helixCount;
    const angle = t * Math.PI * 8;
    helixPos[i * 3] = Math.cos(angle) * 2.4;
    helixPos[i * 3 + 1] = (t - 0.5) * 7.2;
    helixPos[i * 3 + 2] = Math.sin(angle) * 2.4;
  }
  const helix = new THREE.Points(
    new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(helixPos, 3)),
    new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.045,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    })
  );
  world.add(helix);

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let rafId = 0;
  let running = false;
  let last = performance.now();
  let progress = 0;
  let targetProgress = 0;

  function resize() {
    const macBody = document.getElementById("mac-body");
    const width = Math.max(1, section.clientWidth || 1);
    const stageH = section.querySelector(".projects-ascent__stage")?.clientHeight || section.clientHeight || 1;
    const viewH = Math.max(1, macBody?.clientHeight || window.innerHeight || 1);
    const height = Math.min(stageH, viewH);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function onPointerMove(event) {
    pointer.tx = (event.clientX / window.innerWidth - 0.5) * 2;
    pointer.ty = (event.clientY / window.innerHeight - 0.5) * 2;
  }

  let sectionVisible = false;

  function onVisibilityChange() {
    if (document.hidden) stop();
    else if (sectionVisible) start();
  }

  function tick(now) {
    if (!running) return;
    rafId = requestAnimationFrame(tick);
    const dt = Math.min((now - last) * 0.001, 0.05);
    last = now;

    pointer.x += (pointer.tx - pointer.x) * 0.045;
    pointer.y += (pointer.ty - pointer.y) * 0.045;
    progress += (targetProgress - progress) * 0.08;

    if (!reduceMotion) {
      world.rotation.y = pointer.x * 0.1 + progress * 0.8;
      world.rotation.x = 0.12 - pointer.y * 0.04;
      camera.position.y = 0.2 + progress * 1.6;
      camera.lookAt(0, progress * 0.8, 0);
      rings.forEach((ring, index) => {
        ring.rotation.z += dt * (0.08 + index * 0.02);
        ring.scale.setScalar(0.92 + progress * 0.18 + Math.sin(now * 0.001 + index) * 0.02);
      });
      helix.rotation.y += dt * 0.18;
    }

    renderer.render(scene, camera);
  }

  function start() {
    if (running || document.hidden) return;
    running = true;
    last = performance.now();
    window.addEventListener("pointermove", onPointerMove);
    rafId = requestAnimationFrame(tick);
  }

  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    window.removeEventListener("pointermove", onPointerMove);
  }

  resize();
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", onVisibilityChange);

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        sectionVisible = entry.isIntersecting;
        if (entry.isIntersecting) start();
        else stop();
      });
    },
    { root: document.getElementById("mac-body"), threshold: 0.08 }
  );
  observer.observe(section);

  return {
    setProgress(value) {
      targetProgress = value;
    },
    resize,
    kill() {
      stop();
      observer.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      renderer.dispose();
    },
  };
}

function parseLinks(raw) {
  if (!raw) return [];
  return raw
    .split(";")
    .map((pair) => {
      const [label, href] = pair.split("|");
      return { label: (label || "").trim(), href: (href || "").trim() };
    })
    .filter((item) => item.label && item.href);
}

export function initProjectsGallery() {
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  let section = document.getElementById("proyectos");
  const macBody = document.getElementById("mac-body");
  const canvas = document.getElementById("projects-webgl");
  let pass = section && section.querySelector("[data-projects-pass]");
  let detail = document.getElementById("project-detail");
  const cards = Array.from(document.querySelectorAll(".project-pass"));
  const remainingCards = Array.from(document.querySelectorAll(".remaining-project"));
  const allToggle = document.getElementById("projects-all-toggle");
  const allPanel = document.getElementById("projects-all-panel");
  const filters = allPanel
    ? Array.from(allPanel.querySelectorAll(".projects-ascent__filter"))
    : [];
  const allEmpty = document.querySelector("[data-projects-empty]");
  let activeFilter = "todos";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const caseStudy = document.getElementById("project-case");
  const caseDialog = document.getElementById("project-case-dialog");
  const caseClose = document.getElementById("project-case-close");
  const casePrev = document.getElementById("project-case-prev");
  const caseNext = document.getElementById("project-case-next");
  const caseCounter = document.getElementById("project-case-counter");
  const caseSwitchPills = caseStudy
    ? Array.from(caseStudy.querySelectorAll("[data-modal-switch]"))
    : [];
  const caseOpenFull = document.getElementById("project-case-open-full");
  const caseLandingScroll = document.getElementById("project-case-landing-scroll");
  const caseLandingMount = document.getElementById("project-case-landing-mount");
  const modalLightbox = document.getElementById("pj-modal-lightbox");
  const moreButton = document.getElementById("project-detail-more");
  const macWindow = document.getElementById("mac-window");
  const termNav = document.querySelector(".term-nav");
  let activeModalScope = null;
  let activeModalProjectId = "";
  let activeModalPrevId = "";
  let activeModalNextId = "";

  if (!cards.length && remainingCards.length) {
    // Permite abrir los proyectos restantes aunque no haya proyectos destacados.
    section = document.createElement("div");
    pass = document.createElement("div");
    detail = document.createElement("div");
  }

  if (!section || !pass || !detail || (!cards.length && !remainingCards.length) || !macBody) return null;

  if (gsap && ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  let scene = null;
  function ensureScene() {
    if (!scene) {
      scene = initProjectsScene(canvas, section);
      if (scene) scene.setProgress(trigger ? trigger.progress : 0);
    }
    return scene;
  }
  const sceneBoot = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) ensureScene();
    },
    { root: macBody, rootMargin: "180px 0px", threshold: 0.01 }
  );
  sceneBoot.observe(section);
  let currentId = detail.dataset.project || cards[0]?.dataset.project || "";
  let revealed = false;
  let fallbackId = 0;
  let trigger = null;

  const ui = {
    index: document.getElementById("project-detail-index"),
    period: document.getElementById("project-detail-period"),
    title: document.getElementById("project-detail-title"),
    text: document.getElementById("project-detail-text"),
    stack: document.getElementById("project-detail-stack"),
    level: document.getElementById("projects-level"),
    levelTotal: document.getElementById("projects-level-total"),
    levelName: document.getElementById("projects-level-name"),
    meter: document.getElementById("projects-ascent-progress"),
    caseIndex: document.getElementById("project-case-index"),
    casePeriod: document.getElementById("project-case-period"),
    caseCategory: document.getElementById("project-case-category"),
    caseLevel: document.getElementById("project-case-level"),
    caseRoute: document.getElementById("project-case-route"),
    caseTitle: document.getElementById("project-case-title"),
    caseLearn: document.getElementById("project-case-learn"),
    caseDesc: document.getElementById("project-case-desc"),
    caseStack: document.getElementById("project-case-stack"),
    caseLinks: document.getElementById("project-case-links"),
    caseImage: document.getElementById("project-case-image"),
  };
  let caseOpen = false;
  let caseTl = null;
  let panelTl = null;
  let scrollTween = null;

  function smoothScrollMacTo(targetTop, duration = 0.92) {
    const max = Math.max(0, macBody.scrollHeight - macBody.clientHeight);
    const clamped = Math.max(0, Math.min(max, targetTop));
    window.__aboutBuilder?.cancelWheelSmooth?.();
    if (scrollTween) {
      scrollTween.kill();
      scrollTween = null;
    }
    if (!gsap || reduceMotion || Math.abs(clamped - macBody.scrollTop) < 2) {
      macBody.scrollTop = clamped;
      macBody.dispatchEvent(new Event("scroll"));
      if (ScrollTrigger) ScrollTrigger.update();
      return;
    }
    scrollTween = gsap.to(macBody, {
      scrollTop: clamped,
      duration,
      ease: "power2.inOut",
      overwrite: "auto",
      onUpdate: () => {
        macBody.dispatchEvent(new Event("scroll"));
        if (ScrollTrigger) ScrollTrigger.update();
      },
      onComplete: () => {
        scrollTween = null;
      },
    });
  }
  let caseTrigger = null;

  function isMobile() {
    return window.innerWidth < 900;
  }

  function visibleCards() {
    return cards.filter((card) => !card.classList.contains("is-hidden"));
  }

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function readGallery(card) {
    try {
      const parsed = JSON.parse(card.dataset.galleryJson || "[]");
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((item) => item && typeof item.src === "string" && item.src);
    } catch {
      return [];
    }
  }

  function renderCaseGallery(card) {
    const media = caseStudy?.querySelector(".project-case__media");
    if (!media || !ui.caseImage) return;

    const gallery = readGallery(card);
    const mainSrc = card.dataset.image || "";
    const mainCaption = (card.dataset.caption || "").trim();
    if (mainSrc) ui.caseImage.src = mainSrc;
    else ui.caseImage.removeAttribute("src");
    ui.caseImage.hidden = !mainSrc;
    ui.caseImage.alt = card.dataset.alt || "";

    const mainShot = ui.caseImage.closest(".project-case__shot");
    if (mainShot) {
      mainShot.hidden = !mainSrc;
      setShotCaption(mainShot, mainSrc ? mainCaption : "");
    }

    media.querySelectorAll(".project-case__shot").forEach((shot) => {
      if (!shot.contains(ui.caseImage)) shot.remove();
    });
    gallery.forEach((item) => {
      const shot = document.createElement("figure");
      shot.className = "project-case__shot";
      const image = document.createElement("img");
      image.src = item.src;
      image.alt = item.alt || card.dataset.alt || "";
      image.loading = "lazy";
      image.decoding = "async";
      shot.append(image);
      setShotCaption(shot, item.caption || "");
      media.append(shot);
    });

    const stacked =
      gallery.length > 0 ||
      Boolean(mainCaption) ||
      gallery.some((item) => (item.caption || "").trim());
    media.classList.toggle("has-gallery", stacked);
    caseStudy.classList.toggle("has-gallery", gallery.length > 0);
    media.hidden = !mainSrc && gallery.length === 0;
    media.scrollTop = 0;
  }

  function setShotCaption(shot, text) {
    const value = String(text || "").trim();
    let caption = shot.querySelector("figcaption");
    if (!value) {
      caption?.remove();
      return;
    }
    if (!caption) {
      caption = document.createElement("figcaption");
      caption.className = "font-fira";
      shot.append(caption);
    }
    caption.textContent = value;
  }

  function createTechChip(name) {
    const resolved = resolveTech(name);
    const chip = document.createElement("li");
    chip.className = "tech-chip";

    if (resolved.kind === "react") {
      chip.insertAdjacentHTML(
        "afterbegin",
        `<svg class="tech-chip__react" viewBox="-11.5 -10.232 23 20.463" aria-hidden="true"><circle cx="0" cy="0" r="2.05" fill="currentColor"></circle><g stroke="currentColor" stroke-width="1" fill="none"><ellipse rx="11" ry="4.2"></ellipse><ellipse rx="11" ry="4.2" transform="rotate(60)"></ellipse><ellipse rx="11" ry="4.2" transform="rotate(120)"></ellipse></g></svg>`,
      );
    } else if (resolved.icon) {
      const image = document.createElement("img");
      image.src = resolved.icon;
      image.alt = "";
      chip.append(image);
    } else {
      const mark = document.createElement("span");
      mark.className = "tech-chip__text";
      mark.setAttribute("aria-hidden", "true");
      mark.textContent = techMonogram(name);
      chip.append(mark);
    }

    const label = document.createElement("span");
    label.textContent = name;
    chip.append(label);
    return chip;
  }

  function fillDetail(card) {
    const id = card.dataset.project;
    const stack = card.dataset.stackJson
      ? JSON.parse(card.dataset.stackJson)
      : (card.dataset.stack || "").split("|").filter(Boolean);
    const links = card.dataset.linksJson
      ? JSON.parse(card.dataset.linksJson)
      : parseLinks(card.dataset.links);
    const list = card.classList.contains("remaining-project")
      ? remainingCards.filter((item) => !item.hidden)
      : visibleCards();
    const visibleIndex = Math.max(0, list.findIndex((item) => item.dataset.project === id));

    if (!card.classList.contains("remaining-project")) {
      detail.dataset.project = id;
      if (ui.index) ui.index.textContent = pad(visibleIndex + 1) + " / " + pad(list.length);
      if (ui.period) ui.period.textContent = card.dataset.period || "";
      if (ui.title) ui.title.textContent = card.dataset.shortTitle || card.dataset.title || "";
      if (ui.text) ui.text.textContent = card.dataset.desc || card.dataset.text || "";
      if (ui.stack) {
        ui.stack.replaceChildren(...stack.map((item) => createTechChip(item)));
        ui.stack.hidden = stack.length === 0;
        ui.stack.classList.toggle("is-many", stack.length > 4);
      }
      if (ui.level) ui.level.textContent = pad(visibleIndex + 1);
      if (ui.levelTotal) ui.levelTotal.textContent = pad(list.length);
      if (ui.levelName) ui.levelName.textContent = card.dataset.level || "";
      if (moreButton && moreButton.tagName === "A") {
        moreButton.setAttribute("href", card.dataset.href || "/proyectos");
      }
    }
    if (ui.caseIndex) ui.caseIndex.textContent = pad(visibleIndex + 1) + " / " + pad(list.length);
    if (ui.casePeriod) ui.casePeriod.textContent = card.dataset.period || "";
    if (ui.caseCategory) ui.caseCategory.textContent = card.dataset.category || "";
    if (ui.caseLevel) ui.caseLevel.textContent = card.dataset.level || "";
    if (ui.caseRoute) ui.caseRoute.textContent = card.dataset.route || "";
    if (ui.caseTitle) ui.caseTitle.textContent = card.dataset.title || "";
    if (ui.caseLearn) ui.caseLearn.textContent = card.dataset.learn || "";
    if (ui.caseDesc) ui.caseDesc.textContent = card.dataset.desc || "";
    renderCaseGallery(card);
    if (ui.caseStack) {
      ui.caseStack.replaceChildren(
        ...stack.map((item) => createTechChip(item)),
      );
    }
    if (ui.caseLinks) {
      ui.caseLinks.replaceChildren(
        ...links.map((item) => {
          const link = document.createElement("a");
          link.className = "project-detail__link font-fira";
          link.href = item.href;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = item.label;
          return link;
        }),
      );
    }

    const story = document.getElementById("project-case-story");
    if (story && caseStudy) {
      const template = Array.from(caseStudy.querySelectorAll("template[data-case-study]")).find(
        (item) => item.dataset.caseStudy === id,
      );
      story.replaceChildren();
      if (template) story.append(template.content.cloneNode(true));
      const hasStory = story.childElementCount > 0;
      story.hidden = !hasStory;
      const rich = document.getElementById("project-case-rich");
      const richTemplate = Array.from(caseStudy.querySelectorAll("template[data-rich-description]")).find(
        (item) => item.dataset.richDescription === id,
      );
      if (rich) {
        rich.replaceChildren();
        if (richTemplate) rich.append(richTemplate.content.cloneNode(true));
        rich.hidden = !richTemplate;
      }
      if (ui.caseDesc) ui.caseDesc.hidden = Boolean(richTemplate);
      caseStudy.classList.toggle("has-story", hasStory || Boolean(richTemplate));
      const windowEl = caseStudy.querySelector(".project-case__window");
      if (windowEl) windowEl.scrollTop = 0;
      const copy = caseStudy.querySelector(".project-case__copy");
      if (copy) copy.scrollTop = 0;
      const gallery = caseStudy.querySelector(".project-case__media");
      if (gallery) gallery.scrollTop = 0;
    }
  }

  function readCaseFlip(media) {
    const source = caseTrigger?.closest(".remaining-project") || document.querySelector(".project-pass.is-current .project-pass__select") || document.querySelector(".project-pass.is-current");
    if (!source || !media) return null;
    const from = source.getBoundingClientRect();
    const to = media.getBoundingClientRect();
    if (from.width < 8 || from.height < 8 || to.width < 8 || to.height < 8) return null;
    return {
      x: from.left + from.width / 2 - (to.left + to.width / 2),
      y: from.top + from.height / 2 - (to.top + to.height / 2),
      scale: Math.max(0.28, Math.min(from.width / to.width, from.height / to.height)),
    };
  }

  function isModifiedClick(event) {
    return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;
  }

  function mountProjectLanding(projectId) {
    if (!caseStudy || !caseLandingMount) return false;
    const templates = Array.from(caseStudy.querySelectorAll("template[data-project-landing]"));
    const tpl = templates.find((item) => item.dataset.projectLanding === projectId);
    if (!tpl) return false;

    if (activeModalScope) {
      activeModalScope.kill();
      activeModalScope = null;
    }

    activeModalProjectId = projectId;
    activeModalPrevId = tpl.dataset.projectPrev || "";
    activeModalNextId = tpl.dataset.projectNext || "";

    const href = tpl.dataset.projectHref || `/proyectos/${projectId}`;
    const title = tpl.dataset.projectTitle || projectId;
    const idx = Number(tpl.dataset.projectIndex || 0);

    if (ui.caseRoute) ui.caseRoute.textContent = href;
    if (caseOpenFull) caseOpenFull.setAttribute("href", href);
    if (caseDialog) caseDialog.setAttribute("aria-label", title);
    if (caseCounter) {
      caseCounter.textContent = `${pad(idx + 1)} / ${pad(templates.length)}`;
    }
    caseSwitchPills.forEach((pill) => {
      const active = pill.dataset.modalSwitch === projectId;
      pill.classList.toggle("is-active", active);
      pill.setAttribute("aria-pressed", active ? "true" : "false");
      if (active) pill.scrollIntoView({ block: "nearest", inline: "nearest" });
    });

    caseLandingMount.replaceChildren(tpl.content.cloneNode(true));
    if (caseLandingScroll) caseLandingScroll.scrollTop = 0;

    const scopeEl = caseLandingMount.querySelector("[data-project-scope]");
    if (scopeEl) {
      scopeEl.querySelectorAll("[data-modal-project-id]").forEach((link) => {
        link.addEventListener("click", (event) => {
          if (isModifiedClick(event)) return;
          const nextId = link.dataset.modalProjectId;
          if (!nextId) return;
          event.preventDefault();
          mountProjectLanding(nextId);
        });
      });

      scopeEl.querySelectorAll("[data-close-modal]").forEach((btn) => {
        btn.addEventListener("click", () => setCaseOpen(false));
      });

      activeModalScope = initProjectScope(scopeEl, {
        scroller: caseLandingScroll || undefined,
        dialog: modalLightbox || undefined,
      });
    }

    return true;
  }

  function openProjectModal(projectId, triggerEl) {
    if (!caseStudy || !caseLandingMount) return false;
    caseTrigger = triggerEl || null;
    caseStudy.hidden = false;
    const mounted = mountProjectLanding(projectId);
    if (!mounted) {
      caseStudy.hidden = true;
      return false;
    }
    setCaseOpen(true);
    return true;
  }

  function setCaseOpen(open) {
    if (!caseStudy) return;
    if (caseTl) {
      caseTl.kill();
      caseTl = null;
    }

    const chrome = caseStudy.querySelector(".project-case__chrome");
    const win = caseStudy.querySelector(".project-case__window");
    caseOpen = open;

    if (macWindow) macWindow.classList.toggle("is-case-open", open);
    if (termNav) termNav.classList.toggle("is-case-open", open);
    macBody.classList.toggle("is-case-locked", open);
    if (open) window.__portfolioLenis?.stop?.();
    else window.__portfolioLenis?.start?.();

    if (open) {
      caseStudy.hidden = false;
      if (caseClose) caseClose.focus();
      if (!gsap || reduceMotion) return;
      gsap.ticker.wake();

      gsap.set(caseStudy, { autoAlpha: 0 });
      if (win) gsap.set(win, { y: 18, scale: 0.985, autoAlpha: 0 });

      caseTl = gsap.timeline({
        defaults: { ease: "power3.out" },
      });
      caseTl
        .to(caseStudy, { autoAlpha: 1, duration: 0.22 })
        .to(win, { y: 0, scale: 1, autoAlpha: 1, duration: 0.32 }, 0.02)
        .fromTo(chrome, { y: -8, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.26 }, 0.04);
      return;
    }

    const finishClose = () => {
      if (activeModalScope) {
        activeModalScope.kill();
        activeModalScope = null;
      }
      caseStudy.hidden = true;
      if (gsap) gsap.set([caseStudy, chrome, win], { clearProps: "all" });
      if (caseTrigger) caseTrigger.focus({ preventScroll: true });
      else if (moreButton) moreButton.focus();
      caseTrigger = null;
    };

    if (!gsap || reduceMotion) {
      finishClose();
      return;
    }

    caseTl = gsap.timeline({
      defaults: { ease: "power2.in" },
      onComplete: finishClose,
    });
    caseTl
      .to(win, { y: 14, scale: 0.985, autoAlpha: 0, duration: 0.22 }, 0)
      .to(caseStudy, { autoAlpha: 0, duration: 0.24 }, 0.06);
  }

  function paintActive(id) {
    cards.forEach((card) => {
      const active = card.dataset.project === id;
      card.classList.toggle("is-current", active);
      const link = card.querySelector(".project-pass__select");
      if (link && link.tagName === "A") {
        if (active) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      }
    });
  }

  function playScan(card) {
    const scan = card && card.querySelector(".project-pass__scan");
    if (!scan || !gsap || reduceMotion) return;
    gsap.fromTo(
      scan,
      { top: "1.85rem", opacity: 0.95 },
      { top: "100%", opacity: 0, duration: 0.7, ease: "power2.inOut" }
    );
  }

  function setCurrent(id, animate) {
    const card = cards.find((item) => item.dataset.project === id);
    if (!card || card.classList.contains("is-hidden") || currentId === id) {
      if (card && currentId === id) paintActive(id);
      return;
    }

    currentId = id;
    paintActive(id);
    fillDetail(card);

    if (!animate || !gsap || reduceMotion) return;

    gsap.ticker.wake();
    gsap.fromTo(
      detail,
      { opacity: 0.35, y: 8 },
      { opacity: 1, y: 0, duration: 0.32, ease: "power3.out" }
    );
    playScan(card);
  }

  function sizeStage() {
    if (reduceMotion) {
      section.classList.add("is-reduced");
      return;
    }

    section.classList.remove("is-reduced");
    const height = macBody.clientHeight || window.innerHeight;
    const count = Math.max(1, visibleCards().length);
    const step = isMobile() ? 0.86 : 0.7;
    section.style.setProperty("--ascent-stage", height + "px");
    section.style.setProperty("--ascent-scroll", Math.round(height * step * Math.max(1, count - 0.2)) + "px");
    const chrome = 36;
    const imageHeight = Math.max(160, Math.round((pass.clientHeight || height * 0.62) - chrome));
    section.style.setProperty("--pass-image", imageHeight + "px");
  }

  function frameAlignShift(card) {
    const frame = card.querySelector(".project-pass__select");
    const frameHeight = frame ? frame.offsetHeight : card.offsetHeight;
    const passBox = pass.getBoundingClientRect();
    const detailBox = detail.getBoundingClientRect();
    const centeredTop = passBox.top + (pass.clientHeight - frameHeight) / 2;
    return detailBox.top - centeredTop;
  }

  function desktopAlignShift(list, cursor) {
    if (isMobile() || reduceMotion || !list.length || !detail) return 0;
    const shift = frameAlignShift(list[0]);
    if (cursor <= 0) return shift;
    if (cursor >= 1) return 0;
    return shift * (1 - cursor);
  }

  function applyProgress(progress) {
    const list = visibleCards();
    const count = list.length;
    if (!count) return;

    const cursor = count === 1 ? 0 : progress * (count - 1);
    const mobile = isMobile();
    const gap = Math.max(mobile ? 132 : 260, pass.clientHeight * (mobile ? 0.5 : 0.78));
    const alignShift = desktopAlignShift(list, cursor);

    list.forEach((card, index) => {
      const offset = index - cursor;
      const abs = Math.abs(offset);
      let y = reduceMotion ? 0 : offset * gap + alignShift;
      if (mobile && !reduceMotion && abs < 0.55) {
        const maxShift = Math.max(6, (pass.clientHeight - card.offsetHeight) * 0.18);
        y = Math.max(-maxShift, Math.min(maxShift, y));
      }
      const scale = reduceMotion ? 1 : 1 - Math.min(abs, 1.35) * 0.1;
      const autoAlpha = reduceMotion ? 1 : abs > 1.65 ? 0 : 1 - Math.min(abs, 1.2) * 0.3;
      if (gsap) {
        gsap.set(card, {
          xPercent: 0,
          x: reduceMotion ? 0 : -card.offsetWidth / 2,
          yPercent: reduceMotion || mobile ? 0 : -50,
          y: y,
          scale,
          autoAlpha,
          zIndex: Math.round(24 - abs * 5),
        });
      } else {
        card.style.transform = "translate(-50%, calc(-50% + " + y + "px)) scale(" + scale + ")";
        card.style.opacity = String(autoAlpha);
      }
    });

    const nearest = list[Math.max(0, Math.min(count - 1, Math.round(cursor)))];
    if (nearest) setCurrent(nearest.dataset.project, true);
    if (ui.meter) ui.meter.style.transform = "scaleX(" + Math.max(0.08, progress) + ")";
    if (scene) scene.setProgress(progress);
  }

  function refreshTrigger() {
    sizeStage();
    if (ScrollTrigger) ScrollTrigger.refresh();
    if (trigger) applyProgress(trigger.progress);
    else applyProgress(0);
  }

  function scrollToProject(id) {
    const list = visibleCards();
    const index = list.findIndex((card) => card.dataset.project === id);
    if (index < 0 || !trigger) return;
    const progress = list.length <= 1 ? 0 : index / (list.length - 1);
    const top = trigger.start + (trigger.end - trigger.start) * progress;
    smoothScrollMacTo(top, 0.78);
  }

  function scrollOffset() {
    return window.innerWidth < 900 ? 78 : 28;
  }

  function anchorTop(anchor) {
    if (!anchor) return 0;
    return anchor.getBoundingClientRect().top - macBody.getBoundingClientRect().top;
  }

  function applyFilter(filter) {
    const nextFilter = filter || "todos";
    if (nextFilter === activeFilter && allPanel && !allPanel.hidden) return;

    const panelOpen = Boolean(allPanel && !allPanel.hidden);
    const prevPanelHeight = panelOpen ? allPanel.offsetHeight : 0;

    activeFilter = nextFilter;
    filters.forEach((button) => {
      const active = button.dataset.filter === activeFilter;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", active ? "true" : "false");
    });

    const newlyVisibleRemaining = [];
    let visibleRemaining = 0;
    remainingCards.forEach((card) => {
      const show = activeFilter === "todos" || card.dataset.filter === activeFilter;
      card.hidden = !show;
      card.classList.toggle("is-hidden", !show);
      if (show) {
        visibleRemaining += 1;
        newlyVisibleRemaining.push(card);
      }
    });
    if (allEmpty) allEmpty.hidden = visibleRemaining > 0;

    if (!panelOpen || !allPanel) return;

    if (!gsap || reduceMotion) {
      if (ScrollTrigger) ScrollTrigger.refresh();
      return;
    }

    if (panelTl) {
      panelTl.kill();
      panelTl = null;
    }
    window.__aboutBuilder?.cancelWheelSmooth?.();

    const panelInner = allPanel.querySelector(".remaining-projects__panel-inner") || allPanel;
    gsap.set(allPanel, { height: "auto" });
    const nextPanelHeight = panelInner.offsetHeight;
    gsap.set(allPanel, { height: prevPanelHeight, overflow: "hidden" });

    if (nextPanelHeight < prevPanelHeight) {
      const heightDrop = prevPanelHeight - nextPanelHeight;
      const maxAfterFilter = Math.max(
        0,
        macBody.scrollHeight - heightDrop - macBody.clientHeight
      );
      if (macBody.scrollTop > maxAfterFilter) {
        if (scrollTween) scrollTween.kill();
        scrollTween = gsap.to(macBody, {
          scrollTop: maxAfterFilter,
          duration: 0.72,
          ease: "power2.inOut",
          overwrite: "auto",
          onUpdate: () => {
            macBody.dispatchEvent(new Event("scroll"));
          },
          onComplete: () => {
            scrollTween = null;
          },
        });
      }
    }

    panelTl = gsap.timeline({
      onComplete: () => {
        gsap.set(allPanel, { height: "auto", overflow: "visible" });
        if (ScrollTrigger) ScrollTrigger.refresh();
        panelTl = null;
      },
    });
    panelTl.to(
      allPanel,
      {
        height: nextPanelHeight,
        duration: 0.72,
        ease: "power2.inOut",
        onUpdate: () => {
          if (ScrollTrigger) ScrollTrigger.update();
        },
      },
      0
    );
    if (newlyVisibleRemaining.length) {
      panelTl.fromTo(
        newlyVisibleRemaining,
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.54, stagger: 0.045, ease: "power3.out" },
        0.06
      );
    }
  }

  function setAllProjectsOpen(open) {
    if (!allPanel || !allToggle) return;
    const catalogSection = allToggle.closest(".remaining-projects");
    const banner = catalogSection?.querySelector(".remaining-projects__showcase, .remaining-projects__invite-bar");
    const label = allToggle.querySelector("[data-toggle-label]");
    const deckPillLabel = catalogSection?.querySelector("[data-deck-pill-label]");
    const panelInner = allPanel.querySelector(".remaining-projects__panel-inner") || allPanel;
    const filterRow = allPanel.querySelector(".remaining-projects__filters");

    allToggle.setAttribute("aria-expanded", open ? "true" : "false");
    if (label) label.textContent = open ? "Ocultar todos los proyectos" : "Ver todos los proyectos";
    else allToggle.textContent = open ? "Ocultar todos los proyectos" : "Ver todos los proyectos";
    if (deckPillLabel) {
      deckPillLabel.textContent = open
        ? "Archivo desplegado · Click para ocultar"
        : "Click para desplegar archivo";
    }
    catalogSection?.classList.toggle("is-open", open);

    if (panelTl) {
      panelTl.kill();
      panelTl = null;
    }

    if (!gsap || reduceMotion) {
      allPanel.hidden = !open;
      refreshTrigger();
      return;
    }

    window.__aboutBuilder?.cancelWheelSmooth?.();
    const visibleItems = remainingCards.filter(
      (card) => !card.hidden && !card.classList.contains("is-hidden")
    );
    const animTargets = [filterRow, ...visibleItems].filter(Boolean);

    if (open) {
      const wasHidden = allPanel.hidden;
      const startHeight = wasHidden ? 0 : allPanel.offsetHeight;
      const startOpacity = wasHidden ? 0 : Number(gsap.getProperty(allPanel, "opacity")) || 1;

      allPanel.hidden = false;
      gsap.set(allPanel, { height: "auto", overflow: "hidden" });
      const endHeight = panelInner.offsetHeight;
      gsap.set(allPanel, { height: startHeight, opacity: startOpacity });

      if (wasHidden && animTargets.length) {
        gsap.set(animTargets, { opacity: 0, y: 18 });
      }

      const panelTopInView = anchorTop(allPanel);
      const viewH = macBody.clientHeight || window.innerHeight;
      if (panelTopInView > viewH * 0.68) {
        const gentleShift = Math.min(endHeight * 0.55, panelTopInView - viewH * 0.46);
        if (gentleShift > 12) {
          if (scrollTween) scrollTween.kill();
          scrollTween = gsap.to(macBody, {
            scrollTop: macBody.scrollTop + gentleShift,
            duration: 0.98,
            ease: "power2.inOut",
            overwrite: "auto",
            onUpdate: () => {
              macBody.dispatchEvent(new Event("scroll"));
            },
            onComplete: () => {
              scrollTween = null;
            },
          });
        }
      }

      panelTl = gsap.timeline({
        onComplete: () => {
          gsap.set(allPanel, { height: "auto", overflow: "visible" });
          if (ScrollTrigger) ScrollTrigger.refresh();
          panelTl = null;
        },
      });

      panelTl.to(
        allPanel,
        {
          height: endHeight,
          opacity: 1,
          duration: 0.98,
          ease: "power2.inOut",
          onUpdate: () => {
            if (ScrollTrigger) ScrollTrigger.update();
          },
        },
        0
      );

      if (animTargets.length) {
        panelTl.to(
          animTargets,
          {
            opacity: 1,
            y: 0,
            duration: 0.78,
            stagger: 0.06,
            ease: "power3.out",
          },
          0.14
        );
      }
      return;
    }

    const currentHeight = allPanel.offsetHeight;
    if (currentHeight <= 0) {
      allPanel.hidden = true;
      gsap.set(allPanel, { clearProps: "height,opacity,overflow" });
      refreshTrigger();
      return;
    }

    gsap.set(allPanel, { height: currentHeight, overflow: "hidden" });

    const maxAfterClose = Math.max(0, macBody.scrollHeight - currentHeight - macBody.clientHeight);
    let targetScroll = Math.min(macBody.scrollTop, maxAfterClose);
    if (banner && anchorTop(banner) < scrollOffset()) {
      targetScroll = Math.min(
        maxAfterClose,
        Math.max(0, macBody.scrollTop + anchorTop(banner) - scrollOffset())
      );
    }

    if (Math.abs(targetScroll - macBody.scrollTop) > 2) {
      if (scrollTween) scrollTween.kill();
      scrollTween = gsap.to(macBody, {
        scrollTop: targetScroll,
        duration: 0.92,
        ease: "power2.inOut",
        overwrite: "auto",
        onUpdate: () => {
          macBody.dispatchEvent(new Event("scroll"));
        },
        onComplete: () => {
          scrollTween = null;
        },
      });
    }

    panelTl = gsap.timeline({
      onComplete: () => {
        allPanel.hidden = true;
        gsap.set(allPanel, { clearProps: "height,opacity,overflow" });
        if (animTargets.length) {
          gsap.set(animTargets, { clearProps: "opacity,transform" });
        }
        if (ScrollTrigger) ScrollTrigger.refresh();
        panelTl = null;
      },
    });

    if (animTargets.length) {
      panelTl.to(
        animTargets,
        {
          opacity: 0,
          y: -10,
          duration: 0.48,
          ease: "power2.in",
        },
        0
      );
    }

    panelTl.to(
      allPanel,
      {
        height: 0,
        opacity: 0,
        duration: 0.92,
        ease: "power2.inOut",
        onUpdate: () => {
          if (ScrollTrigger) ScrollTrigger.update();
        },
      },
      0
    );
  }

  function move(step) {
    const list = visibleCards();
    if (!list.length) return;
    const idx = Math.max(0, list.findIndex((card) => card.dataset.project === currentId));
    const next = list[Math.max(0, Math.min(list.length - 1, idx + step))];
    if (next) scrollToProject(next.dataset.project);
  }

  function showFinalState() {
    section.querySelectorAll(".projects-ascent__intro, .project-pass, .project-detail").forEach((el) => {
      el.style.opacity = "1";
      el.style.visibility = "visible";
    });
  }

  function revealGallery() {
    if (revealed) return;
    revealed = true;
    if (fallbackId) window.clearTimeout(fallbackId);

    if (!gsap || reduceMotion) {
      showFinalState();
      applyProgress(0);
      return;
    }

    gsap.ticker.wake();
    const intro = section.querySelector(".projects-ascent__intro");
    gsap.fromTo(intro, { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.55, ease: "power3.out" });
    gsap.fromTo(
      detail,
      { y: 14, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.45, ease: "power3.out" }
    );
    gsap.fromTo(
      visibleCards(),
      { autoAlpha: 0 },
      { autoAlpha: 1, duration: 0.4, stagger: 0.05, ease: "power2.out", onComplete: () => applyProgress(trigger ? trigger.progress : 0) }
    );
  }

  function setupTrigger() {
    if (reduceMotion || !ScrollTrigger || !cards.length) {
      applyProgress(0);
      return;
    }

    if (trigger) trigger.kill();
    trigger = ScrollTrigger.create({
      id: "projects-ascent",
      trigger: section,
      scroller: macBody,
      start: "top top",
      end: "bottom bottom",
      scrub: 0.55,
      invalidateOnRefresh: true,
      onUpdate: (self) => applyProgress(self.progress),
      onRefresh: (self) => applyProgress(self.progress),
    });
  }

  if (ui.levelTotal) ui.levelTotal.textContent = pad(cards.length);

  cards.forEach((card) => {
    const link = card.querySelector(".project-pass__select");
    if (!link) return;
    link.addEventListener("click", (event) => {
      if (isModifiedClick(event)) return;
      const id = card.dataset.project;
      if (!id) return;
      if (openProjectModal(id, link)) {
        event.preventDefault();
        fillDetail(card);
        currentId = id;
        paintActive(currentId);
      }
    });
  });

  if (moreButton) {
    moreButton.addEventListener("click", (event) => {
      if (isModifiedClick(event)) return;
      const id = currentId || cards[0]?.dataset.project;
      if (id && openProjectModal(id, moreButton)) {
        event.preventDefault();
      }
    });
  }

  remainingCards.forEach((card) => {
    const openLink = card.querySelector(".remaining-project__open");
    openLink?.addEventListener("click", (event) => {
      if (isModifiedClick(event)) return;
      const id = card.dataset.project;
      if (id && openProjectModal(id, openLink)) {
        event.preventDefault();
      }
    });
  });

  filters.forEach((button) => {
    button.addEventListener("click", () => {
      applyFilter(button.dataset.filter);
    });
  });
  if (allToggle) {
    allToggle.addEventListener("click", () => {
      setAllProjectsOpen(allToggle.getAttribute("aria-expanded") !== "true");
    });
  }

  const showcaseCard = document.querySelector("[data-projects-showcase]");
  if (showcaseCard) {
    showcaseCard.addEventListener("pointermove", (event) => {
      const rect = showcaseCard.getBoundingClientRect();
      showcaseCard.style.setProperty("--mx", event.clientX - rect.left + "px");
      showcaseCard.style.setProperty("--my", event.clientY - rect.top + "px");
    });
  }

  const previewDeck = document.querySelector("[data-projects-deck]");
  if (previewDeck && allToggle) {
    previewDeck.addEventListener("click", () => {
      setAllProjectsOpen(allToggle.getAttribute("aria-expanded") !== "true");
    });
  }

  if (caseClose) caseClose.addEventListener("click", () => setCaseOpen(false));
  if (casePrev) {
    casePrev.addEventListener("click", () => {
      if (activeModalPrevId) mountProjectLanding(activeModalPrevId);
    });
  }
  if (caseNext) {
    caseNext.addEventListener("click", () => {
      if (activeModalNextId) mountProjectLanding(activeModalNextId);
    });
  }
  caseSwitchPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      const targetId = pill.dataset.modalSwitch;
      if (targetId && targetId !== activeModalProjectId) {
        mountProjectLanding(targetId);
      }
    });
  });

  document.addEventListener("keydown", (event) => {
    if (caseOpen && event.key === "Escape") {
      if (modalLightbox?.open) return;
      const contactDialog = document.getElementById("contact-dialog");
      if (contactDialog && !contactDialog.hidden) return;
      event.preventDefault();
      setCaseOpen(false);
    }
  });

  section.addEventListener("keydown", (event) => {
    if (caseOpen) return;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      move(1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      move(-1);
    } else if (/^[1-9]$/.test(event.key)) {
      const card = visibleCards()[Number(event.key) - 1];
      if (card) {
        event.preventDefault();
        scrollToProject(card.dataset.project);
      }
    }
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) revealGallery();
      });
      syncProjectsChrome();
    },
    { root: macBody, threshold: 0.08, rootMargin: "0px 0px -6% 0px" }
  );
  observer.observe(section);

  macBody.addEventListener(
    "scroll",
    () => {
      if (ScrollTrigger) ScrollTrigger.update();
      if (isInspectingProjects()) revealGallery();
      syncProjectsChrome();
      if (!trigger && !reduceMotion) {
        const max = Math.max(1, section.offsetHeight - macBody.clientHeight);
        const local = Math.min(1, Math.max(0, (macBody.scrollTop - section.offsetTop) / max));
        applyProgress(local);
      }
    },
    { passive: true }
  );

  window.addEventListener("resize", () => {
    if (scene) scene.resize();
    refreshTrigger();
  });

  sizeStage();
  setupTrigger();
  applyProgress(0);
  paintActive(currentId);

  requestAnimationFrame(() => {
    refreshTrigger();
    if (isInspectingProjects()) revealGallery();
    syncProjectsChrome();
  });

  fallbackId = window.setTimeout(() => {
    if (!revealed) {
      revealed = true;
      showFinalState();
      applyProgress(trigger ? trigger.progress : 0);
    }
  }, 1800);

  if (reduceMotion) revealGallery();

  return {
    revealGallery,
    syncProjectsChrome,
    scene,
    kill() {
      if (fallbackId) window.clearTimeout(fallbackId);
      if (activeModalScope) activeModalScope.kill();
      if (caseTl) caseTl.kill();
      if (panelTl) panelTl.kill();
      if (scrollTween) scrollTween.kill();
      if (trigger) trigger.kill();
      observer.disconnect();
      sceneBoot.disconnect();
      if (scene) scene.kill();
    },
  };
}
