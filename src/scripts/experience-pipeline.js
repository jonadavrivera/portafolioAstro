/**
 * EXPERIENCE SESSION — historial de documentos dentro del navegador.
 * Los tres roles permanecen visibles. GSAP revela el historial;
 * Three.js sostiene el anillo orbital, frames y partículas.
 */
import "./three-lite.js";

const ABOUT_URL = "jonadavrivera.com/sobre-mi";
const EXPERIENCE_URL = "jonadavrivera.com/experiencia";

const SESSION_3D = {
  promenal: { rotSpeed: 0.05, tiltX: 0.14, tiltZ: 0.03, focus: 0 },
  contacto: { rotSpeed: 0.068, tiltX: 0.22, tiltZ: -0.04, focus: 1 },
  freelance: { rotSpeed: 0.038, tiltX: 0.1, tiltZ: 0.06, focus: 2 },
};

export function isInspectingExperience() {
  const macWindow = document.getElementById("mac-window");
  const macBody = document.getElementById("mac-body");
  const section = document.getElementById("experiencia");

  if (!macWindow || !macBody || !section) return false;
  if (!macWindow.classList.contains("is-interactive")) return false;

  const bodyRect = macBody.getBoundingClientRect();
  const sectionRect = section.getBoundingClientRect();
  const projects = document.getElementById("proyectos");
  if (projects) {
    const projectsRect = projects.getBoundingClientRect();
    if (projectsRect.top <= bodyRect.top + bodyRect.height * 0.58) return false;
  }
  const tech = document.getElementById("tecnologias");
  if (tech) {
    const techRect = tech.getBoundingClientRect();
    if (techRect.top <= bodyRect.top + bodyRect.height * 0.58) return false;
  }
  return (
    sectionRect.top <= bodyRect.top + bodyRect.height * 0.58 &&
    sectionRect.bottom > bodyRect.top + 48
  );
}

export function syncExperienceChrome() {
  const urlPath = document.getElementById("browser-url-path");
  const statusLabel = document.getElementById("stage-status-label");
  const macBody = document.getElementById("mac-body");
  const inspecting = isInspectingExperience();

  if (!inspecting && macBody) {
    const projects = document.getElementById("proyectos");
    if (projects) {
      const bodyRect = macBody.getBoundingClientRect();
      const projectsRect = projects.getBoundingClientRect();
      if (projectsRect.top <= bodyRect.top + bodyRect.height * 0.58) {
        return false;
      }
    }
  }

  if (macBody) {
    if (inspecting) macBody.dataset.route = "experiencia";
    else if (macBody.dataset.route === "experiencia") delete macBody.dataset.route;
  }

  if (inspecting && urlPath) {
    urlPath.textContent = EXPERIENCE_URL;
  } else if (urlPath && urlPath.textContent === EXPERIENCE_URL) {
    urlPath.textContent = ABOUT_URL;
  }

  if (inspecting && statusLabel) {
    statusLabel.textContent = "HISTORY · 3 SESIONES LIVE";
  }

  return inspecting;
}

function createWireGrid(THREE, size, divisions) {
  const points = [];
  const half = size / 2;
  const step = size / divisions;
  for (let i = 0; i <= divisions; i++) {
    const t = -half + i * step;
    points.push(new THREE.Vector3(-half, 0, t), new THREE.Vector3(half, 0, t));
    points.push(new THREE.Vector3(t, 0, -half), new THREE.Vector3(t, 0, half));
  }
  return new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })
  );
}

function createCodeRibbon(THREE, count) {
  const positions = new Float32Array(count * 3);
  const lanes = 15;
  for (let i = 0; i < count; i++) {
    const lane = (i % lanes) - (lanes - 1) / 2;
    positions[i * 3] = lane * 1.15 + (Math.random() - 0.5) * 0.28;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 6.8;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 10;
  }
  return new THREE.Points(
    new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(positions, 3)),
    new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.07,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    })
  );
}

function getVisibleCanvasSize(section, fallbackHeight) {
  const macBody = document.getElementById("mac-body");
  const width = Math.max(1, section.clientWidth || 1);
  const viewH = Math.max(1, macBody?.clientHeight || window.innerHeight || 1);
  const sectionH = Math.max(1, fallbackHeight || section.clientHeight || viewH);
  return { width, height: Math.min(sectionH, viewH) };
}

function initExperienceScene(canvas, section) {
  const THREE = window.THREE;
  if (!THREE || !canvas || !section) return null;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: "default",
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x050507, 0.045);
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 60);
  camera.position.set(0, 2.4, 7.4);
  camera.lookAt(0, 0.2, 0);

  const world = new THREE.Group();
  scene.add(world);

  const floor = createWireGrid(THREE, 32, 28);
  floor.position.y = -2.35;
  world.add(floor);

  const wall = createWireGrid(THREE, 28, 16);
  wall.rotation.x = Math.PI / 2;
  wall.position.set(0, 1.4, -6.2);
  world.add(wall);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.8, 0.018, 10, 96),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
  );
  ring.rotation.x = Math.PI * 0.5;
  ring.position.y = -0.4;
  world.add(ring);

  const scan = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 0.06),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  scan.rotation.x = Math.PI / 2;
  scan.position.y = -2.32;
  scan.scale.x = 2.1;
  world.add(scan);

  const particles = createCodeRibbon(THREE, window.innerWidth < 768 ? 120 : 180);
  world.add(particles);

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const current3D = { rotSpeed: 0.05, tiltX: 0.08, tiltZ: 0.01, focus: 0 };
  let target3D = SESSION_3D.promenal;
  let rafId = 0;
  let running = false;
  let last = performance.now();
  let ringAngle = 0;
  let scanZ = -7;

  function resize() {
    const { width, height } = getVisibleCanvasSize(section);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function onPointerMove(event) {
    pointer.tx = (event.clientX / window.innerWidth - 0.5) * 2;
    pointer.ty = (event.clientY / window.innerHeight - 0.5) * 2;
  }

  function onVisibilityChange() {
    if (document.hidden) stop();
    else if (sectionVisible) start();
  }

  function tick(now) {
    if (!running) return;
    rafId = requestAnimationFrame(tick);
    const dt = Math.min((now - last) * 0.001, 0.05);
    last = now;

    pointer.x += (pointer.tx - pointer.x) * 0.04;
    pointer.y += (pointer.ty - pointer.y) * 0.04;
    current3D.rotSpeed += (target3D.rotSpeed - current3D.rotSpeed) * 0.04;
    current3D.tiltX += (target3D.tiltX - current3D.tiltX) * 0.04;
    current3D.tiltZ += (target3D.tiltZ - current3D.tiltZ) * 0.04;

    if (!reduceMotion) {
      world.rotation.y = pointer.x * 0.1 + Math.sin(now * 0.00018) * 0.05;
      world.rotation.x = current3D.tiltX - pointer.y * 0.04;
      world.rotation.z = current3D.tiltZ;
      ringAngle += dt * current3D.rotSpeed;
      ring.rotation.z = ringAngle;
      particles.position.y = Math.sin(now * 0.00035) * 0.18;
      const pos = particles.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) + dt * 0.55;
        if (y > 3.4) y = -3.4;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
      scanZ += dt * 2.4;
      if (scanZ > 7) scanZ = -7;
      scan.position.z = scanZ;
    }

    renderer.render(scene, camera);
  }

  let sectionVisible = false;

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
    setSession(session) {
      target3D = SESSION_3D[session] || SESSION_3D.promenal;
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

export function initExperiencePipeline() {
  const gsap = window.gsap;
  const section = document.getElementById("experiencia");
  const macBody = document.getElementById("mac-body");
  const canvas = document.getElementById("experience-webgl");
  const docs = Array.from(document.querySelectorAll(".experience-doc"));
  const historyItems = Array.from(document.querySelectorAll(".experience-session__history-item"));
  const historyFill = document.querySelector(".experience-session__history-fill");
  const packet = document.querySelector(".experience-session__history-packet");
  const railFill = document.querySelector(".experience-session__rail-fill");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!section || !docs.length) return null;

  let scene = null;
  function ensureScene() {
    if (!scene) scene = initExperienceScene(canvas, section);
    return scene;
  }
  const sceneBoot = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) ensureScene();
    },
    { root: macBody, rootMargin: "180px 0px", threshold: 0.01 }
  );
  sceneBoot.observe(section);
  let revealed = false;
  let packetTween = null;
  let fallbackId = 0;

  function setCurrent(session) {
    docs.forEach((doc) => {
      doc.classList.toggle("is-current", doc.dataset.session === session);
    });
    historyItems.forEach((item) => {
      item.classList.toggle("is-current", item.dataset.session === session);
    });
    if (scene) scene.setSession(session);
  }

  function showFinalState() {
    historyItems.forEach((item) => item.classList.add("is-lit"));
    if (historyFill) historyFill.style.transform = "scaleX(1)";
    if (railFill) railFill.style.transform = "scaleY(1)";
    if (packet) packet.style.opacity = "0";
    docs.forEach((doc) => {
      doc.style.opacity = "1";
      doc.style.visibility = "visible";
      doc.style.transform = "none";
    });
    [
      ".experience-session__kicker",
      ".experience-session__title",
      ".experience-session__status",
      ".experience-session__history",
      ".experience-session__history-item",
      ".experience-term__line",
    ].forEach((sel) => {
      section.querySelectorAll(sel).forEach((el) => {
        el.style.opacity = "1";
        el.style.transform = "none";
      });
    });
  }

  function startPacketLoop() {
    if (!gsap || reduceMotion || !packet) return;
    packet.style.opacity = "1";
    packetTween = gsap.fromTo(
      packet,
      { left: "0%" },
      { left: "100%", duration: 3.2, ease: "none", repeat: -1 }
    );
  }

  function revealSession() {
    if (revealed) return;
    revealed = true;
    if (fallbackId) window.clearTimeout(fallbackId);

    if (!gsap || reduceMotion) {
      showFinalState();
      return;
    }

    gsap.ticker.wake();

    const history = section.querySelector(".experience-session__history");
    const title = section.querySelector(".experience-session__title");
    const kicker = section.querySelector(".experience-session__kicker");
    const status = section.querySelector(".experience-session__status");

    const tl = gsap.timeline({
      defaults: { ease: "power3.out" },
      onComplete: startPacketLoop,
    });

    if (kicker) tl.fromTo(kicker, { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.38 }, 0);
    if (title) tl.fromTo(title, { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55 }, 0.06);
    if (status) tl.fromTo(status, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4 }, 0.14);
    if (history) tl.fromTo(history, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5 }, 0.12);

    if (historyFill) {
      tl.fromTo(historyFill, { scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: "power2.inOut" }, 0.18);
    }
    if (railFill) {
      tl.fromTo(railFill, { scaleY: 0 }, { scaleY: 1, duration: 0.9, ease: "power2.inOut" }, 0.18);
    }

    historyItems.forEach((item, index) => {
      tl.fromTo(item, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.32 }, 0.22 + index * 0.08);
      tl.add(() => item.classList.add("is-lit"), 0.28 + index * 0.16);
    });

    const glyphs = section.querySelectorAll(".experience-session__glyph");
    if (glyphs.length) {
      tl.fromTo(
        glyphs,
        { opacity: 0 },
        { opacity: 1, duration: 0.7, stagger: 0.08, ease: "power2.out" },
        0.2
      );
      glyphs.forEach((glyph, index) => {
        gsap.to(glyph, {
          y: index % 2 === 0 ? -8 : 8,
          duration: 5 + index * 0.4,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
        });
      });
    }

    docs.forEach((doc, index) => {
      const scan = doc.querySelector(".experience-doc__scan");
      const lines = doc.querySelectorAll(".experience-term__line");
      const startAt = 0.28 + index * 0.16;

      tl.fromTo(
        doc,
        { y: 36, opacity: 0, scale: 0.985 },
        { y: 0, opacity: 1, scale: 1, duration: 0.68 },
        startAt
      );

      tl.fromTo(
        doc.querySelector(".experience-doc__company"),
        { y: 10, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.4 },
        startAt + 0.12
      );

      if (scan) {
        tl.fromTo(
          scan,
          { top: "2.05rem", opacity: 0.95 },
          { top: "100%", opacity: 0, duration: 0.78, ease: "power2.inOut" },
          startAt + 0.1
        );
      }

      if (lines.length) {
        tl.fromTo(
          lines,
          { x: -8, opacity: 0 },
          { x: 0, opacity: 1, duration: 0.28, stagger: 0.08, ease: "power2.out" },
          startAt + 0.28
        );
      }

      tl.from(
        doc.querySelectorAll(".experience-doc__stack li"),
        { y: 8, opacity: 0, stagger: 0.03, duration: 0.24 },
        startAt + 0.42
      );
    });
  }

  if (gsap && !reduceMotion) {
    gsap.set(docs, { opacity: 0, y: 24 });
    gsap.set(section.querySelectorAll(".experience-term__line"), { opacity: 0, x: -8 });
    gsap.set(
      section.querySelectorAll(
        ".experience-session__kicker, .experience-session__title, .experience-session__status, .experience-session__history, .experience-session__history-item"
      ),
      { opacity: 0 }
    );
    if (historyFill) gsap.set(historyFill, { scaleX: 0 });
    if (railFill) gsap.set(railFill, { scaleY: 0 });
  }

  docs.forEach((doc) => {
    doc.addEventListener("pointerenter", () => setCurrent(doc.dataset.session));
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) revealSession();
      });
      syncExperienceChrome();
    },
    { root: macBody, threshold: 0.08, rootMargin: "0px 0px -6% 0px" }
  );
  observer.observe(section);

  if (macBody) {
    macBody.addEventListener(
      "scroll",
      () => {
        if (isInspectingExperience()) revealSession();
        syncExperienceChrome();
      },
      { passive: true }
    );
  }

  requestAnimationFrame(() => {
    if (isInspectingExperience()) revealSession();
    syncExperienceChrome();
  });

  fallbackId = window.setTimeout(() => {
    const hidden = docs.some((doc) => Number(getComputedStyle(doc).opacity) < 0.2);
    if (!revealed || hidden) {
      revealed = true;
      showFinalState();
    }
  }, 1800);

  if (reduceMotion) revealSession();

  return {
    revealSession,
    syncExperienceChrome,
    scene,
    kill() {
      if (packetTween) packetTween.kill();
      if (fallbackId) window.clearTimeout(fallbackId);
      observer.disconnect();
      sceneBoot.disconnect();
      if (scene) scene.kill();
    },
  };
}
