/**
 * CERTIFICATES CAROUSEL — carga el JSON de formación y arma un carrusel 3D infinito.
 * La tarjeta central crece, la descripción sigue al certificado activo y el movimiento
 * es lento y continuo. Los botones permiten avanzar o retroceder.
 */

const FALLBACK_CERTIFICATES = [
  {
    id: "maestria-unir",
    title: "Maestría en Dirección e Ingeniería en Sitios Web",
    issuer: "UNIR México",
    description: "Posgrado en dirección e ingeniería de sitios web.",
    image: "/assets/images/certificados/maestria-unir.svg",
    alt: "Tarjeta de la maestría en Dirección e Ingeniería en Sitios Web, UNIR México",
  },
  {
    id: "digital-pm-miu",
    title: "Certificado en Digital Project Management",
    issuer: "MIU City University Miami",
    description: "Certificado en gestión de proyectos digitales.",
    image: "/assets/images/certificados/digital-pm-miu.svg",
    alt: "Tarjeta del certificado en Digital Project Management, MIU City University Miami",
  },
  {
    id: "ingenieria-utc",
    title: "Ingeniería en Sistemas Computacionales",
    issuer: "Universidad Tres Culturas",
    description: "Formación universitaria en sistemas computacionales.",
    image: "/assets/images/certificados/ingenieria-utc.svg",
    alt: "Tarjeta de Ingeniería en Sistemas Computacionales, Universidad Tres Culturas",
  },
];

export async function loadCertificates() {
  try {
    const response = await fetch("/data/certificates.json");
    if (!response.ok) throw new Error("No se pudo leer certificates.json");
    const data = await response.json();
    if (!Array.isArray(data.certificates) || !data.certificates.length) {
      return FALLBACK_CERTIFICATES;
    }
    return data.certificates.filter((item) => item && item.image && item.title);
  } catch (error) {
    return FALLBACK_CERTIFICATES;
  }
}

function wrapIndex(index, total) {
  return ((index % total) + total) % total;
}

function lerp(current, target, amount) {
  return current + (target - current) * amount;
}

export function initCertificateCarousel(section, certificates) {
  if (!section || !certificates.length) return null;

  const viewport = section.querySelector("[data-cert-carousel]");
  const track = section.querySelector("[data-cert-track]");
  const titleEl = section.querySelector("[data-cert-now]");
  const descEl = section.querySelector("[data-cert-desc]");
  const indexEl = section.querySelector("[data-cert-index]");
  const prevBtn = section.querySelector("[data-cert-prev]");
  const nextBtn = section.querySelector("[data-cert-next]");
  if (!viewport || !track) return null;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const total = certificates.length;
  const slotCount = 11;
  const half = Math.floor(slotCount / 2);
  const cards = [];

  track.innerHTML = "";
  for (let i = 0; i < slotCount; i++) {
    const card = document.createElement("article");
    card.className = "cert-carousel__card";
    const image = document.createElement("img");
    image.draggable = false;
    card.appendChild(image);
    track.appendChild(card);
    cards.push({ card, image, certIndex: -1 });
  }

  let offset = 0;
  let target = 0;
  let running = false;
  let dragging = false;
  let dragMoved = false;
  let lastX = 0;
  let lastY = 0;
  let pauseUntil = 0;
  let lastTime = 0;
  let activeIndex = -1;
  let frame = 0;
  const autoSpeed = 0.085;

  function spacing() {
    const width = viewport.clientWidth || 1;
    if (width < 480) return width / 2.05;
    if (width < 900) return width / 3.35;
    return width / 4.35;
  }

  function currentIndex() {
    return wrapIndex(Math.round(offset), total);
  }

  function currentCertificate() {
    return certificates[currentIndex()];
  }

  function syncCopy() {
    const index = currentIndex();
    if (index === activeIndex) return;
    activeIndex = index;
    const item = certificates[index];
    if (titleEl) titleEl.textContent = item.title + " · " + item.issuer;
    if (descEl) descEl.textContent = item.description || item.issuer;
    if (indexEl) {
      indexEl.textContent =
        String(index + 1).padStart(2, "0") + " / " + String(total).padStart(2, "0");
    }
  }

  function render() {
    const gap = spacing();
    const base = Math.floor(offset);
    const frac = offset - base;
    const mobile = viewport.clientWidth < 480;

    cards.forEach((entry, slot) => {
      const visual = slot - half - frac;
      const certIndex = wrapIndex(base + slot - half, total);
      const item = certificates[certIndex];
      const dist = Math.abs(visual);
      const scale = dist < 1 ? 1.34 - dist * 0.4 : Math.max(0.66, 0.94 - (dist - 1) * 0.07);
      const rotate = Math.max(-58, Math.min(58, visual * (mobile ? -18 : -24)));
      const x = visual * gap;
      const y = dist * (mobile ? 2 : 3.5);
      const z = (1 - Math.min(dist, 4) / 4) * 110;
      const opacity =
        dist > 4.6 ? 0 : dist < 0.55 ? 1 : Math.max(0.24, 1 - (dist - 0.55) * 0.22);
      const isCenter = dist < 0.5;

      if (entry.certIndex !== certIndex) {
        entry.certIndex = certIndex;
        entry.image.src = item.image;
        entry.image.alt = item.alt || item.title;
      }

      entry.card.style.opacity = String(opacity);
      entry.card.style.zIndex = String(Math.round(40 - dist * 6));
      entry.card.classList.toggle("is-center", isCenter);
      entry.card.style.transform =
        "translate(-50%, -50%) perspective(1400px) translate3d(" +
        x +
        "px, " +
        y +
        "px, " +
        z +
        "px) rotateY(" +
        rotate +
        "deg) scale(" +
        scale +
        ")";
    });

    syncCopy();
  }

  function goBy(step) {
    target = Math.round(offset) + step;
    pauseUntil = performance.now() + 3200;
  }

  function onPointerDown(event) {
    if (event.button != null && event.button !== 0) return;
    dragging = true;
    dragMoved = false;
    lastX = event.clientX;
    lastY = event.clientY;
    viewport.classList.add("is-dragging");
    if (viewport.setPointerCapture) viewport.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event) {
    if (!dragging) return;
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    if (!dragMoved && Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
      dragging = false;
      viewport.classList.remove("is-dragging");
      return;
    }
    if (Math.abs(dx) > 4) dragMoved = true;
    if (!dragMoved) return;
    offset -= dx / Math.max(spacing(), 1);
    target = offset;
    lastX = event.clientX;
    lastY = event.clientY;
    pauseUntil = performance.now() + 2600;
    render();
  }

  function onPointerUp() {
    if (!dragging) return;
    dragging = false;
    viewport.classList.remove("is-dragging");
    target = Math.round(offset);
    pauseUntil = performance.now() + 2200;
  }

  function onKeyDown(event) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goBy(-1);
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goBy(1);
    }
  }

  function tick(now) {
    if (!running) return;
    const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
    lastTime = now;

    if (!dragging) {
      const paused = now < pauseUntil;
      if (!reduceMotion && !paused) target += autoSpeed * dt;
      const ease = reduceMotion ? 1 : paused ? 0.16 : 0.08;
      offset = lerp(offset, target, ease);
    }

    if (Math.abs(offset) > total * 40) {
      const shift = total * 20 * Math.sign(offset);
      offset -= shift;
      target -= shift;
    }

    render();
    frame = requestAnimationFrame(tick);
  }

  viewport.addEventListener("pointerdown", onPointerDown);
  viewport.addEventListener("pointermove", onPointerMove);
  viewport.addEventListener("pointerup", onPointerUp);
  viewport.addEventListener("pointercancel", onPointerUp);
  viewport.addEventListener("keydown", onKeyDown);
  if (prevBtn) prevBtn.addEventListener("click", () => goBy(-1));
  if (nextBtn) nextBtn.addEventListener("click", () => goBy(1));

  viewport.tabIndex = 0;
  render();

  return {
    getFrontCertificate: currentCertificate,
    start() {
      if (running) return;
      running = true;
      lastTime = 0;
      frame = requestAnimationFrame(tick);
    },
    stop() {
      running = false;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    },
    resize: render,
    kill() {
      running = false;
      if (frame) cancelAnimationFrame(frame);
      viewport.removeEventListener("pointerdown", onPointerDown);
      viewport.removeEventListener("pointermove", onPointerMove);
      viewport.removeEventListener("pointerup", onPointerUp);
      viewport.removeEventListener("pointercancel", onPointerUp);
      viewport.removeEventListener("keydown", onKeyDown);
    },
  };
}
