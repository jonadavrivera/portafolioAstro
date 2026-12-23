/**
 * PROJECTS ASCENT — el scroll interno selecciona cada deploy.
 * El escenario queda fijo; las tarjetas avanzan por un lado.
 * GSAP + ScrollTrigger mueven el pase; Three.js sostiene los anillos de crecimiento.
 */

const ABOUT_URL = "jonathanrivera.dev/sobre-mi";
const PROJECTS_URL = "jonathanrivera.dev/proyectos";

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
  return (
    sectionRect.top <= bodyRect.top + bodyRect.height * 0.58 &&
    sectionRect.bottom > bodyRect.top + 48
  );
}

export function syncProjectsChrome() {
  const urlPath = document.getElementById("browser-url-path");
  const statusLabel = document.getElementById("stage-status-label");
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

  if (inspecting && statusLabel) {
    statusLabel.textContent = "GROWTH · SCROLL SELECT LIVE";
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
      antialias: true,
      powerPreference: "high-performance",
    });
  } catch (error) {
    return null;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x07080c, 0.045);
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

  const helixCount = window.innerWidth < 768 ? 70 : 120;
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
    const width = section.clientWidth || 1;
    const height = section.querySelector(".projects-ascent__stage")?.clientHeight || section.clientHeight || 1;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function onPointerMove(event) {
    pointer.tx = (event.clientX / window.innerWidth - 0.5) * 2;
    pointer.ty = (event.clientY / window.innerHeight - 0.5) * 2;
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
    if (running) return;
    running = true;
    last = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }

  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", onPointerMove);

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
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
      window.removeEventListener("pointermove", onPointerMove);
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
  const section = document.getElementById("proyectos");
  const macBody = document.getElementById("mac-body");
  const canvas = document.getElementById("projects-webgl");
  const pass = section && section.querySelector("[data-projects-pass]");
  const detail = document.getElementById("project-detail");
  const tech = document.getElementById("project-tech");
  const cards = Array.from(document.querySelectorAll(".project-pass"));
  const filters = Array.from(document.querySelectorAll(".projects-ascent__filter"));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!section || !pass || !detail || !tech || !cards.length || !macBody) return null;

  if (gsap && ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  const scene = initProjectsScene(canvas, section);
  let currentId = detail.dataset.project || cards[0].dataset.project;
  let revealed = false;
  let fallbackId = 0;
  let trigger = null;

  const ui = {
    index: document.getElementById("project-tech-index"),
    period: document.getElementById("project-tech-period"),
    category: document.getElementById("project-tech-category"),
    route: document.getElementById("project-tech-route"),
    title: document.getElementById("project-detail-title"),
    learn: document.getElementById("project-detail-learn"),
    techLearn: document.getElementById("project-tech-learn"),
    desc: document.getElementById("project-detail-desc"),
    stack: document.getElementById("project-tech-stack"),
    links: document.getElementById("project-detail-links"),
    level: document.getElementById("projects-level"),
    levelTotal: document.getElementById("projects-level-total"),
    levelName: document.getElementById("projects-level-name"),
    meter: document.getElementById("projects-ascent-progress"),
  };

  function isMobile() {
    return window.innerWidth < 900;
  }

  function visibleCards() {
    return cards.filter((card) => !card.classList.contains("is-hidden"));
  }

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function fillDetail(card) {
    const id = card.dataset.project;
    const stack = (card.dataset.stack || "").split("|").filter(Boolean);
    const links = parseLinks(card.dataset.links);
    const list = visibleCards();
    const visibleIndex = Math.max(0, list.findIndex((item) => item.dataset.project === id));

    detail.dataset.project = id;
    tech.dataset.project = id;
    if (ui.index) ui.index.textContent = pad(visibleIndex + 1) + " / " + pad(list.length);
    if (ui.period) ui.period.textContent = card.dataset.period || "";
    if (ui.category) ui.category.textContent = card.dataset.category || "";
    if (ui.route) ui.route.textContent = card.dataset.route || "";
    if (ui.title) ui.title.textContent = card.dataset.title || "";
    if (ui.learn) ui.learn.textContent = card.dataset.learn || "";
    if (ui.techLearn) ui.techLearn.textContent = card.dataset.learn || "";
    if (ui.desc) ui.desc.textContent = card.dataset.desc || "";
    if (ui.level) ui.level.textContent = pad(visibleIndex + 1);
    if (ui.levelTotal) ui.levelTotal.textContent = pad(list.length);
    if (ui.levelName) ui.levelName.textContent = card.dataset.level || "";
    if (ui.stack) {
      ui.stack.innerHTML = stack.map((item) => "<li>" + item + "</li>").join("");
    }
    if (ui.links) {
      ui.links.innerHTML = links
        .map(
          (item) =>
            '<a class="project-detail__link font-fira" href="' +
            item.href +
            '" target="_blank" rel="noopener noreferrer">' +
            item.label +
            "</a>"
        )
        .join("");
    }
  }

  function paintActive(id) {
    cards.forEach((card) => {
      const active = card.dataset.project === id;
      card.classList.toggle("is-current", active);
      const button = card.querySelector(".project-pass__select");
      if (button) button.setAttribute("aria-pressed", active ? "true" : "false");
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
      [tech, detail],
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
  }

  function applyProgress(progress) {
    const list = visibleCards();
    const count = list.length;
    if (!count) return;

    const cursor = count === 1 ? 0 : progress * (count - 1);
    const mobile = isMobile();
    const gap = Math.max(mobile ? 132 : 260, pass.clientHeight * (mobile ? 0.5 : 0.78));

    list.forEach((card, index) => {
      const offset = index - cursor;
      const abs = Math.abs(offset);
      let y = reduceMotion ? 0 : offset * gap;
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
          y: mobile && !reduceMotion ? y + 6 : y,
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
    const start = macBody.scrollTop;
    const dist = top - start;
    if (reduceMotion || Math.abs(dist) < 2) {
      macBody.scrollTop = top;
      macBody.dispatchEvent(new Event("scroll"));
      if (ScrollTrigger) ScrollTrigger.update();
      return;
    }

    const duration = 520;
    const t0 = performance.now();
    function step() {
      const t = Math.min(1, (performance.now() - t0) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      macBody.scrollTop = start + dist * eased;
      macBody.dispatchEvent(new Event("scroll"));
      if (ScrollTrigger) ScrollTrigger.update();
      if (t < 1) window.setTimeout(step, 16);
    }
    step();
  }

  function applyFilter(filter) {
    filters.forEach((button) => {
      const active = button.dataset.filter === filter;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", active ? "true" : "false");
    });

    cards.forEach((card) => {
      const show = filter === "todos" || card.dataset.filter === filter;
      card.classList.toggle("is-hidden", !show);
    });

    const next = visibleCards()[0];
    currentId = "";
    if (next) setCurrent(next.dataset.project, false);
    refreshTrigger();
    if (next) scrollToProject(next.dataset.project);
  }

  function move(step) {
    const list = visibleCards();
    if (!list.length) return;
    const idx = Math.max(0, list.findIndex((card) => card.dataset.project === currentId));
    const next = list[Math.max(0, Math.min(list.length - 1, idx + step))];
    if (next) scrollToProject(next.dataset.project);
  }

  function showFinalState() {
    section.querySelectorAll(".projects-ascent__intro, .project-tech, .project-pass, .project-detail").forEach((el) => {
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
      [tech, detail],
      { y: 14, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.08, ease: "power3.out" }
    );
    gsap.fromTo(
      visibleCards(),
      { autoAlpha: 0 },
      { autoAlpha: 1, duration: 0.4, stagger: 0.05, ease: "power2.out", onComplete: () => applyProgress(trigger ? trigger.progress : 0) }
    );
  }

  function setupTrigger() {
    if (reduceMotion || !ScrollTrigger) {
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
    const button = card.querySelector(".project-pass__select");
    if (!button) return;
    button.addEventListener("click", () => scrollToProject(card.dataset.project));
  });
  filters.forEach((button) => {
    button.addEventListener("click", () => applyFilter(button.dataset.filter));
  });

  section.addEventListener("keydown", (event) => {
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
      if (trigger) trigger.kill();
      observer.disconnect();
      if (scene) scene.kill();
    },
  };
}
