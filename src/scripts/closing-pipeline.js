/**
 * CLOSING PIPELINE — tecnologías, proceso, formación y contacto.
 * El chrome del navegador cambia de ruta al recorrer las últimas secciones.
 */

import "./three-lite.js";
import { initCertificateCarousel, loadCertificates } from "./certificates-orbit.js";

const ABOUT_URL = "jonadavrivera.com/sobre-mi";
const ROUTES = [
  {
    id: "cierre",
    url: "jonadavrivera.com",
    route: "cierre",
  },
  {
    id: "formacion",
    url: "jonadavrivera.com/formacion",
    route: "formacion",
  },
  {
    id: "proceso",
    url: "jonadavrivera.com/proceso",
    route: "proceso",
  },
  {
    id: "tecnologias",
    url: "jonadavrivera.com/tecnologias",
    route: "tecnologias",
  },
];

const EMAIL = "jonadavidrivera@gmail.com";

function sectionInView(section, macBody, ratio = 0.58) {
  if (!section || !macBody) return false;
  const bodyRect = macBody.getBoundingClientRect();
  const sectionRect = section.getBoundingClientRect();
  return (
    sectionRect.top <= bodyRect.top + bodyRect.height * ratio &&
    sectionRect.bottom > bodyRect.top + 48
  );
}

export function getClosingRoute() {
  const macWindow = document.getElementById("mac-window");
  const macBody = document.getElementById("mac-body");
  if (!macWindow || !macBody) return null;
  if (!macWindow.classList.contains("is-interactive")) return null;

  return ROUTES.find((route) => sectionInView(document.getElementById(route.id), macBody)) || null;
}

export function isInspectingClosing() {
  return Boolean(getClosingRoute());
}

export function syncClosingChrome() {
  const urlPath = document.getElementById("browser-url-path");
  const macBody = document.getElementById("mac-body");
  const macWindow = document.getElementById("mac-window");
  const route = getClosingRoute();

  if (macBody) {
    if (route) macBody.dataset.route = route.route;
    else if (ROUTES.some((item) => item.route === macBody.dataset.route)) {
      delete macBody.dataset.route;
    }
  }

  if (macWindow) {
    macWindow.classList.toggle("is-production", Boolean(route && route.id === "cierre"));
  }

  if (route && urlPath) urlPath.textContent = route.url;

  return Boolean(route);
}

function initTechScene(canvas, section) {
  const THREE = window.THREE;
  if (!THREE || !canvas || !section) return null;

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
  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 40);
  camera.position.set(0, 0, 8);

  const group = new THREE.Group();
  scene.add(group);

  const nodes = [];
  for (let i = 0; i < 28; i++) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.035, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })
    );
    mesh.position.set((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 4.4, (Math.random() - 0.5) * 3);
    group.add(mesh);
    nodes.push(mesh);
  }

  let frame = 0;
  let rafId = 0;
  let running = false;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function resize() {
    const macBody = document.getElementById("mac-body");
    const width = Math.max(1, section.clientWidth || 1);
    const viewH = Math.max(1, macBody?.clientHeight || window.innerHeight || 1);
    const height = Math.min(Math.max(1, section.clientHeight || viewH), viewH);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function tick() {
    if (!running) return;
    frame += 1;
    if (!reduceMotion) {
      group.rotation.y += 0.0018;
      nodes.forEach((node, index) => {
        node.position.y += Math.sin(frame * 0.01 + index) * 0.0015;
      });
    }
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(tick);
  }

  resize();
  window.addEventListener("resize", resize);
  return {
    start() {
      if (running || document.hidden) return;
      running = true;
      tick();
    },
    stop() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    },
    resize,
    kill() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      window.removeEventListener("resize", resize);
      renderer.dispose();
    },
  };
}

function initContactDialog() {
  const dialog = document.getElementById("contact-dialog");
  const openers = document.querySelectorAll("[data-contact-open]");
  const closers = document.querySelectorAll("[data-contact-close]");
  const copyBtn = document.querySelector("[data-contact-copy]");
  const feedback = document.querySelector("[data-contact-feedback]");
  if (!dialog || !openers.length) return;

  let lastFocus = null;

  function openDialog() {
    lastFocus = document.activeElement;
    dialog.hidden = false;
    const closeBtn = dialog.querySelector("[data-contact-close]");
    if (closeBtn) closeBtn.focus();
  }

  function closeDialog() {
    dialog.hidden = true;
    if (feedback) feedback.hidden = true;
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  openers.forEach((button) => button.addEventListener("click", openDialog));
  closers.forEach((button) => button.addEventListener("click", closeDialog));

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !dialog.hidden) closeDialog();
  });

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(EMAIL);
      } catch (error) {
        const area = document.createElement("textarea");
        area.value = EMAIL;
        area.setAttribute("readonly", "");
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
      }
      if (feedback) feedback.hidden = false;
    });
  }
}

export function initClosingPipeline() {
  const macBody = document.getElementById("mac-body");
  const macWindow = document.getElementById("mac-window");
  const tech = document.getElementById("tecnologias");
  const process = document.getElementById("proceso");
  const formacion = document.getElementById("formacion");
  const close = document.getElementById("cierre");
  if (!macBody || !tech || !process || !formacion || !close) return null;

  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const year = document.querySelector("[data-current-year]");
  if (year) year.textContent = String(new Date().getFullYear());

  initContactDialog();

  let techScene = null;
  function ensureTechScene() {
    if (!techScene) techScene = initTechScene(document.getElementById("tech-webgl"), tech);
    return techScene;
  }
  const install = document.querySelector("[data-tech-install]");
  const steps = [...process.querySelectorAll("[data-work-step]")];
  const certList = formacion.querySelector("[data-cert-list]");
  let certScene = null;

  function sizeFormacion() {
    if (reduceMotion) formacion.classList.add("is-reduced");
    else formacion.classList.remove("is-reduced");
  }

  function isFormacionVisible() {
    const bodyRect = macBody.getBoundingClientRect();
    const rect = formacion.getBoundingClientRect();
    return rect.bottom > bodyRect.top && rect.top < bodyRect.bottom;
  }

  function startFormacionScene() {
    if (!certScene) return;
    certScene.resize();
    certScene.start();
  }

  function stopFormacionScene() {
    if (certScene) certScene.stop();
  }

  function renderCertificateFallback(certificates) {
    if (!certList) return;
    certList.replaceChildren(
      ...certificates.map((item) => {
        const li = document.createElement("li");
        const img = document.createElement("img");
        img.src = item.image;
        img.alt = item.alt || item.title;
        const title = document.createElement("span");
        title.className = "font-fira";
        title.textContent = item.title + " · " + item.issuer;
        const description = document.createElement("span");
        description.className = "font-fira";
        description.textContent = item.description || "";
        li.append(img, title, description);
        return li;
      }),
    );
  }

  function applyProcess(progress) {
    const active = Math.min(steps.length - 1, Math.floor(progress * steps.length));
    steps.forEach((step, index) => step.classList.toggle("is-active", index <= active));
  }

  if (ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);

    ScrollTrigger.create({
      id: "work-pipeline",
      trigger: process,
      scroller: macBody,
      start: "top 78%",
      end: "bottom 75%",
      scrub: 0.4,
      onUpdate: (self) => applyProcess(self.progress),
    });

  } else {
    applyProcess(1);
  }

  if (install && gsap && !reduceMotion) {
    const messages = [
      "npm install · resolviendo módulos",
      "added 28 packages · stack listo",
      "lockfile estable · listo para el pipeline",
    ];
    let index = 0;
    window.setInterval(() => {
      index = (index + 1) % messages.length;
      install.textContent = messages[index];
    }, 2400);
  } else if (install) {
    install.textContent = "added 28 packages · stack listo";
  }

  const revealed = new WeakSet();
  if (gsap && !reduceMotion) {
    [tech, process, formacion, close].forEach((section) => {
      gsap.set(
        section.querySelectorAll(
          ".tech-stack__intro, .tech-stack__manifest, .tech-group, .work-pipeline__intro, .work-card, .cert-carousel__intro, .deploy-live__layout"
        ),
        { opacity: 0, y: 18 }
      );
    });
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.target === tech) {
          if (entry.isIntersecting) ensureTechScene()?.start();
          else techScene?.stop();
        }
        if (entry.target === formacion) {
          if (entry.isIntersecting) startFormacionScene();
          else stopFormacionScene();
        }
        if (entry.isIntersecting && gsap && !reduceMotion && !revealed.has(entry.target)) {
          revealed.add(entry.target);
          gsap.to(
            entry.target.querySelectorAll(
              ".tech-stack__intro, .tech-stack__manifest, .tech-group, .work-pipeline__intro, .work-card, .cert-carousel__intro, .deploy-live__layout"
            ),
            { opacity: 1, y: 0, duration: 0.68, stagger: 0.055, ease: "power3.out" }
          );
        }
      });
      syncClosingChrome();
    },
    { root: macBody, threshold: 0.1 }
  );

  [tech, process, formacion, close].forEach((section) => observer.observe(section));

  macBody.addEventListener(
    "scroll",
    () => {
      if (ScrollTrigger) ScrollTrigger.update();
      syncClosingChrome();
    },
    { passive: true }
  );

  window.addEventListener("resize", () => {
    sizeFormacion();
    if (techScene) techScene.resize();
    if (certScene) certScene.resize();
    if (ScrollTrigger) ScrollTrigger.refresh();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      techScene?.stop();
      stopFormacionScene();
      return;
    }
    if (techScene && tech.getBoundingClientRect().bottom > 0) {
      const bodyRect = macBody.getBoundingClientRect();
      const techRect = tech.getBoundingClientRect();
      if (techRect.bottom > bodyRect.top && techRect.top < bodyRect.bottom) techScene.start();
    }
    if (isFormacionVisible()) startFormacionScene();
  });

  sizeFormacion();
  applyProcess(0);
  syncClosingChrome();

  loadCertificates().then((certificates) => {
    renderCertificateFallback(certificates);
    if (!certificates.length) {
      formacion.querySelectorAll("[data-cert-index], [data-cert-now], [data-cert-desc]").forEach((el) => {
        el.textContent = "";
      });
      formacion.querySelectorAll("[data-cert-prev], [data-cert-next]").forEach((el) => {
        el.disabled = true;
      });
    }
    if (reduceMotion) {
      formacion.classList.add("is-reduced");
    } else {
      certScene = initCertificateCarousel(formacion, certificates);
      if (!certScene) formacion.classList.add("is-fallback");
      else if (isFormacionVisible()) startFormacionScene();
    }
    if (ScrollTrigger) ScrollTrigger.refresh();
  });

  requestAnimationFrame(() => {
    if (ScrollTrigger) ScrollTrigger.refresh();
  });

  return {
    syncClosingChrome,
    kill() {
      observer.disconnect();
      stopFormacionScene();
      if (techScene) techScene.kill();
      if (certScene) certScene.kill();
    },
  };
}
