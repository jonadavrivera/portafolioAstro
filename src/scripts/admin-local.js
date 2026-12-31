// @ts-nocheck
import {
  DEFAULT_PROJECT_THEME,
  PROJECT_TEMPLATES,
  PROJECT_THEME_PRESETS,
  SITE_URL,
  getContrastingHex,
  getProjectHref,
  getProjectPriority,
  getProjectTemplate,
  resolveProjectTheme,
  sortProjectsByPriority,
} from "../utils/project-routing.ts";

let richEditor = null;
let pendingRichEditor = null;
let richEditorModule = null;

function destroyRichEditor() {
  pendingRichEditor = null;
  if (richEditor) {
    const previous = richEditor;
    richEditor = null;
    previous.destroy();
  }
}

function richDescriptionField(project) {
  const id = `admin-field-${++fieldId}`;
  const textarea = el("textarea", { id, rows: 6 });
  textarea.value = project.desc || "";
  const wrapper = el(
    "div",
    { class: "field wide rich-description-field" },
    el("label", { for: id }, "Descripción detallada (editor enriquecido)"),
    textarea,
    el(
      "small",
      { class: "hint" },
      "Puedes dar formato, agregar enlaces o insertar imágenes directamente. Se guardan en public/images/proyectos.",
    ),
  );
  pendingRichEditor = { textarea, project };
  return wrapper;
}

async function mountRichEditor() {
  const pending = pendingRichEditor;
  if (!pending) return;
  try {
    richEditorModule ||= await import("./admin-rich-editor.js");
    if (pendingRichEditor !== pending || !pending.textarea.isConnected) return;
    richEditor = richEditorModule.createRichEditor(pending.textarea, pending.project, {
      upload: async (file) => {
        window.__portfolioAdminWriting = Date.now();
        try {
          const base64 = await readAsBase64(file);
          const result = await request("upload-image", {
            folder: "proyectos",
            filename: file.name,
            base64,
          });
          return result.url;
        } finally {
          window.__portfolioAdminWriting = Date.now();
        }
      },
      onChange: changed,
      onError: (message) => setStatus(message, true),
      onUploadState: (delta) => {
        uploading = Math.max(0, uploading + delta);
        updateStatus();
      },
    });
  } catch (error) {
    setStatus(`No se pudo cargar el editor visual: ${error.message}`, true);
  }
}

const STORAGE_KEY = "portfolio-local-admin-v2";
const sidebar = document.getElementById("sidebarList");
const editor = document.getElementById("editor");
const statusEl = document.getElementById("status");
const saveButton = document.getElementById("saveAll");
const discardButton = document.getElementById("discard");
const addActions = document.getElementById("addActions");
const layout = document.getElementById("adminLayout");

let state = null;
let baseline = "";
let revision = "";
let token = "";
let tab = "projects";
let projectSubtab = "general";
const selected = { projects: null, techGroups: null, certificates: null };
let saving = false;
let uploading = 0;
let fieldId = 0;
let preview = false;
let statusMessage = "";
let statusError = false;
const newProjects = new WeakMap();

const labels = {
  projects: "Proyectos",
  techGroups: "Tecnologías",
  certificates: "Certificados",
};

const templateBadges = Object.fromEntries(PROJECT_TEMPLATES.map((t) => [t.id, t.badge]));

const PROJECT_SUBTABS = [
  ["general", "General"],
  ["design", "Plantilla y colores"],
  ["journey", "Resumen y trayectoria"],
  ["tech", "Tecnologías"],
  ["media", "Galería e historia"],
  ["seo", "SEO y ruta"],
];

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key === "class") node.className = value;
    else if (key.startsWith("on") && typeof value === "function") {
      node.addEventListener(key.slice(2), value);
    } else if (["value", "checked", "disabled", "hidden", "type", "placeholder", "accept"].includes(key)) {
      node[key] = value;
    } else {
      node.setAttribute(key, value === true ? "" : String(value));
    }
  }
  append(node, children);
  return node;
}

function append(node, children) {
  for (const child of children.flat(Infinity)) {
    if (child === undefined || child === null || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

function button(text, onclick, kind = "secondary", attrs = {}) {
  return el("button", { type: "button", class: kind, onclick, ...attrs }, text);
}

function isDirty() {
  return state !== null && JSON.stringify(state) !== baseline;
}

function setStatus(message = "", error = false) {
  statusMessage = message;
  statusError = error;
  updateStatus();
}

function updateStatus() {
  const dirty = isDirty();
  statusEl.textContent = uploading
    ? "Subiendo imagen..."
    : statusMessage || (dirty ? "Cambios sin guardar" : "Todo guardado");
  statusEl.classList.toggle("error", statusError);
  saveButton.disabled = !state || saving || uploading > 0 || !dirty;
  discardButton.disabled = !state || saving || uploading > 0 || !dirty;
}

function persistSession() {
  if (!state) return;
  try {
    const indices = {};
    for (const key of Object.keys(selected)) {
      indices[key] = Math.max(0, state[key].indexOf(selected[key]));
    }
    const session = { tab, projectSubtab, indices };
    if (isDirty()) {
      session.draft = state;
      session.revision = revision;
    }
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    // El aviso de salida protege los cambios si el almacenamiento no está disponible.
  }
}

function changed() {
  statusMessage = "";
  statusError = false;
  persistSession();
  updateStatus();
  renderSidebar();
  const heading = editor.querySelector(".editor-header h1");
  if (heading && selected[tab]) heading.textContent = itemTitle(selected[tab]);
  if (tab === "projects" && selected.projects) {
    const item = selected.projects;
    const routeBtn = editor.querySelector("[data-project-route-link]");
    if (routeBtn) {
      const href = getProjectHref(item);
      routeBtn.href = href;
      routeBtn.textContent = `Ver ${href} ↗`;
    }
    const group = state.projects.filter(
      (p) =>
        (p.featured !== false) === (item.featured !== false) &&
        getProjectPriority(p) === getProjectPriority(item),
    );
    const idx = group.indexOf(item);
    const upBtn = editor.querySelector('[data-move-dir="-1"]');
    const downBtn = editor.querySelector('[data-move-dir="1"]');
    if (upBtn) upBtn.disabled = idx <= 0;
    if (downBtn) downBtn.disabled = idx < 0 || idx >= group.length - 1;
  }
}

function field(obj, key, label, options = {}) {
  const id = `admin-field-${++fieldId}`;
  let input;
  const value = obj[key] ?? "";
  if (options.type === "textarea") {
    input = el("textarea", {
      id,
      rows: options.rows || 3,
      placeholder: options.placeholder,
      class: options.code ? "code-input" : "",
      spellcheck: options.code ? "false" : undefined,
    });
    input.value = value;
  } else if (options.type === "select") {
    input = el(
      "select",
      { id },
      options.choices.map(([choice, text]) => el("option", { value: choice }, text)),
    );
    input.value = options.initial ?? value;
  } else {
    input = el("input", {
      id,
      type: options.type || "text",
      value,
      placeholder: options.placeholder,
      list: options.list,
      step: options.step,
    });
  }

  const update = () => {
    if (options.set) options.set(input.value);
    else if (options.optional && input.value === "") delete obj[key];
    else obj[key] = input.value;
    options.after?.(input.value);
    changed();
  };
  input.addEventListener(options.type === "select" ? "change" : "input", update);
  if (options.onchange) input.addEventListener("change", () => options.onchange(input));
  if (options.onfocus) input.addEventListener("focus", () => options.onfocus(input));

  return el(
    "div",
    { class: `field${options.wide ? " wide" : ""}` },
    el("label", { for: id }, label),
    input,
    options.hint ? el("small", { class: "hint" }, options.hint) : null,
  );
}

function checkbox(text, checked, onchange) {
  const input = el("input", { type: "checkbox", checked });
  input.addEventListener("change", () => onchange(input.checked));
  return el("label", { class: "check" }, input, el("span", {}, text));
}

function safeImage(src) {
  if (!src) return "";
  if (src.startsWith("/") && !src.startsWith("//")) return src;
  try {
    const url = new URL(src);
    return ["http:", "https:"].includes(url.protocol) ? src : "";
  } catch {
    return "";
  }
}

async function request(endpoint, body, retry = true) {
  const headers = { "X-Portfolio-Admin": "1" };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    headers["X-Portfolio-Token"] = token;
  }
  const response = await fetch(`/__admin/${endpoint}`, {
    method: body === undefined ? "GET" : "POST",
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  let json;
  try {
    json = await response.json();
  } catch {
    throw new Error(`El servidor respondió con un error (${response.status}).`);
  }
  if (
    response.status === 403 &&
    body !== undefined &&
    retry &&
    String(json.error || "").includes("sesión del administrador expiró")
  ) {
    const fresh = await request("state");
    token = fresh.token;
    return request(endpoint, body, false);
  }
  if (!response.ok) throw new Error(json.error || "No se pudo completar la solicitud.");
  return json;
}

function readAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.readAsDataURL(file);
  });
}

function imageField(obj, key, label, folder, options = {}) {
  const id = `admin-field-${++fieldId}`;
  const img = el("img", { class: "image-preview", alt: "" });
  const empty = el("div", { class: "image-preview image-empty" }, "Sin imagen");

  const refresh = () => {
    const src = safeImage(obj[key]);
    img.hidden = !src;
    empty.hidden = Boolean(src);
    if (src) img.src = src;
    else img.removeAttribute("src");
  };
  img.addEventListener("error", () => {
    img.hidden = true;
    empty.hidden = false;
    empty.textContent = "No se pudo cargar la imagen";
  });
  img.addEventListener("load", () => {
    img.hidden = false;
    empty.hidden = true;
  });

  const fileInput = el("input", {
    id,
    type: "file",
    accept: ".png,.jpg,.jpeg,.webp,.gif,.avif,.svg",
  });
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setStatus("La imagen debe pesar como máximo 10 MB.", true);
      fileInput.value = "";
      return;
    }
    uploading++;
    window.__portfolioAdminWriting = Date.now();
    updateStatus();
    try {
      const base64 = await readAsBase64(file);
      const result = await request("upload-image", { folder, filename: file.name, base64 });
      obj[key] = result.url;
      options.after?.(result.url);
      window.__portfolioAdminWriting = Date.now();
      changed();
      renderEditor(true);
      setStatus("Imagen subida. Guarda los cambios para publicarla en el portafolio.");
    } catch (error) {
      setStatus(error.message, true);
      fileInput.value = "";
    } finally {
      uploading--;
      window.__portfolioAdminWriting = Date.now();
      updateStatus();
    }
  });

  const pathField = field(obj, key, label, {
    optional: options.optional,
    placeholder: folder === "certificados" ? "/assets/images/certificados/..." : `/images/${folder}/...`,
    after: () => {
      empty.textContent = "Sin imagen";
      refresh();
    },
  });
  refresh();

  return el(
    "div",
    { class: "image-field wide" },
    el("div", { class: "image-thumb" }, img, empty),
    el(
      "div",
      { class: "image-controls" },
      pathField,
      el("div", { class: "field" }, el("label", { for: id }, "Subir imagen"), fileInput),
    ),
  );
}

function slugify(text) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function uniqueValue(base, items, key, exclude = null) {
  let value = base;
  let n = 2;
  while (items.some((item) => item !== exclude && item[key] === value)) {
    value = `${base}-${n++}`;
  }
  return value;
}

function move(list, item, direction, predicate = () => true) {
  const subset = list.filter(predicate);
  const index = subset.indexOf(item);
  const other = subset[index + direction];
  if (!other) return;
  const a = list.indexOf(item);
  const b = list.indexOf(other);
  [list[a], list[b]] = [list[b], list[a]];
  changed();
  render();
}

function itemTitle(item) {
  return item?.title || item?.name || item?.id || "Sin título";
}

function ensureTheme(project) {
  if (!project.theme || typeof project.theme !== "object") {
    project.theme = { ...DEFAULT_PROJECT_THEME };
  }
  return project.theme;
}

function ensureSummary(project) {
  if (!project.summary || typeof project.summary !== "object") {
    project.summary = { challenge: "", solution: "", impact: "" };
  }
  return project.summary;
}

function ensureSeo(project) {
  if (!project.seo || typeof project.seo !== "object") {
    project.seo = { title: "", description: "", keywords: [] };
  }
  return project.seo;
}

function renderSidebar() {
  sidebar.replaceChildren();
  addActions.replaceChildren();
  if (!state) return;

  document.querySelectorAll("[data-tab]").forEach((btn) => {
    const active = btn.dataset.tab === tab;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });

  const addList = (items) => {
    if (!items.length) sidebar.append(el("p", { class: "hint empty-list" }, "Todavía no hay elementos."));
    for (const item of items) {
      const active = selected[tab] === item;
      const children =
        tab === "projects"
          ? [
              el(
                "span",
                { class: "sidebar-item-row" },
                el(
                  "span",
                  { class: "sidebar-item-title" },
                  el("span", {
                    class: "sidebar-dot",
                    style: `background:${resolveProjectTheme(item).accent}`,
                  }),
                  el("span", {}, itemTitle(item)),
                ),
                el("span", { class: "sidebar-pill" }, templateBadges[getProjectTemplate(item)] || "Editorial"),
              ),
              el("small", {}, `${getProjectHref(item)} · Prioridad: ${getProjectPriority(item)}`),
            ]
          : [
              el("span", {}, itemTitle(item)),
              tab === "techGroups"
                ? el("small", {}, `${item.items.length}`)
                : tab === "certificates"
                  ? el("small", {}, item.issuer || "")
                  : null,
            ];

      sidebar.append(
        el(
          "button",
          {
            type: "button",
            class: `list-item${active ? " active" : ""}`,
            "aria-current": active ? "true" : undefined,
            onclick: () => {
              selected[tab] = item;
              persistSession();
              render();
            },
          },
          ...children,
        ),
      );
    }
  };

  if (tab === "projects") {
    const featured = sortProjectsByPriority(state.projects.filter((p) => p.featured !== false));
    const rest = sortProjectsByPriority(state.projects.filter((p) => p.featured === false));
    sidebar.append(el("h2", { class: "group-title" }, `Proyectos destacados (${featured.length})`));
    addList(featured);
    sidebar.append(el("h2", { class: "group-title" }, `Proyectos restantes (${rest.length})`));
    addList(rest);
    addActions.append(
      button("+ Nuevo destacado", () => addProject(true), "primary"),
      button("+ Nuevo proyecto restante", () => addProject(false)),
    );
  } else {
    addList(state[tab]);
    addActions.append(
      button(tab === "techGroups" ? "+ Nuevo grupo" : "+ Nuevo certificado", addOther, "primary"),
    );
  }
}

function addProject(featured) {
  const id = uniqueValue("nuevo-proyecto", state.projects, "id");
  let route = `/${id}`;
  let n = 2;
  while (state.projects.some((p) => p.route === route)) route = `/${id}-${n++}`;
  const index = String(state.projects.length + 1).padStart(2, "0");
  const preset = PROJECT_THEME_PRESETS[state.projects.length % PROJECT_THEME_PRESETS.length];
  const project = {
    id,
    route,
    filter: "web",
    index,
    period: String(new Date().getFullYear()),
    category: "Aplicación Web",
    level: "",
    title: "Nuevo proyecto",
    shortTitle: "Nuevo proyecto",
    learn: "",
    desc: "",
    stack: [],
    links: [],
    image: "",
    imageAlt: "",
    imageCaption: "",
    gallery: [],
    meta: "",
    text: "",
    learnShort: "",
    featured,
    priority: 0,
    template: "editorial",
    theme: { ...preset.theme },
    tagline: "",
    role: "",
    client: "",
    summary: { challenge: "", solution: "", impact: "" },
    metrics: [],
    journey: [
      {
        id: crypto.randomUUID(),
        phase: "01 · Descubrimiento",
        title: "Planeación y alcance del proyecto",
        period: "",
        description: "",
        deliverables: [],
      },
    ],
    techDetails: [],
    seo: { title: "", description: "", keywords: [] },
    caseStudy: [],
  };
  state.projects.push(project);
  newProjects.set(project, { id: true, route: true, shortTitle: true });
  selected.projects = project;
  projectSubtab = "general";
  changed();
  render();
  const title = editor.querySelector("[data-project-title] input");
  title?.focus();
  title?.select();
}

function addOther() {
  let item;
  if (tab === "techGroups") {
    item = {
      id: uniqueValue("nuevo-grupo", state.techGroups, "id"),
      title: "Nuevo grupo",
      items: [],
    };
  } else {
    item = {
      id: uniqueValue("nuevo-certificado", state.certificates, "id"),
      title: "Nuevo certificado",
      issuer: "",
      description: "",
      image: "",
      alt: "",
    };
  }
  state[tab].push(item);
  selected[tab] = item;
  changed();
  render();
}

function editorHeader(item) {
  const list = state[tab];
  const sameGroup =
    tab === "projects"
      ? (p) =>
          (p.featured !== false) === (item.featured !== false) &&
          getProjectPriority(p) === getProjectPriority(item)
      : () => true;
  const group = list.filter(sameGroup);
  const index = group.indexOf(item);
  const projectHref = tab === "projects" ? getProjectHref(item) : "";

  return el(
    "div",
    { class: "editor-header" },
    el("div", {}, el("p", { class: "eyebrow" }, labels[tab]), el("h1", {}, itemTitle(item))),
    el(
      "div",
      { class: "actions" },
      tab === "projects"
        ? el(
            "a",
            {
              href: projectHref,
              target: "_blank",
              rel: "noopener",
              class: "route-link-btn",
              "data-project-route-link": "true",
              title: "Abre la landing page del proyecto (guarda primero para ver cambios nuevos)",
            },
            `Ver ${projectHref} ↗`,
          )
        : null,
      button("↑ Subir", () => move(list, item, -1, sameGroup), "secondary", {
        disabled: index <= 0,
        "aria-label": "Mover elemento hacia arriba",
        "data-move-dir": "-1",
      }),
      button("↓ Bajar", () => move(list, item, 1, sameGroup), "secondary", {
        disabled: index < 0 || index >= group.length - 1,
        "aria-label": "Mover elemento hacia abajo",
        "data-move-dir": "1",
      }),
      button(
        "Eliminar",
        () => {
          if (!window.confirm(`¿Eliminar "${itemTitle(item)}"? El cambio se aplicará al guardar.`)) return;
          const position = list.indexOf(item);
          list.splice(position, 1);
          selected[tab] = list[Math.min(position, list.length - 1)] || null;
          changed();
          render();
        },
        "danger",
      ),
    ),
  );
}

function section(title, ...children) {
  return el("section", { class: "editor-section" }, el("h2", {}, title), ...children);
}

function grid(...children) {
  return el("div", { class: "grid" }, ...children);
}

function renderTemplateWireframe(id) {
  if (id === "showcase") {
    return el(
      "div",
      { class: "template-wireframe template-wireframe--showcase", "aria-hidden": "true" },
      el("div", { class: "wf-line", style: "width:48%" }),
      el("div", { class: "wf-box", style: "width:76%" }),
    );
  }
  return el(
    "div",
    { class: `template-wireframe template-wireframe--${id}`, "aria-hidden": "true" },
    el("div", {}, el("div", { class: "wf-line" }), el("div", { class: "wf-line wf-line--sm" })),
    el("div", { class: "wf-box" }),
  );
}

function renderDesignTab(project) {
  const theme = ensureTheme(project);
  const activeTemplate = getProjectTemplate(project);
  const livePreview = el("div", { class: "theme-live-preview" });

  const paintPreview = () => {
    const t = resolveProjectTheme(project);
    const onAccent = getContrastingHex(t.accent);
    const tplMeta = PROJECT_TEMPLATES.find((item) => item.id === getProjectTemplate(project)) || PROJECT_TEMPLATES[0];
    livePreview.style.backgroundColor = t.bg;
    livePreview.style.color = t.text;
    livePreview.style.borderColor = `${t.accent}55`;
    livePreview.replaceChildren(
      el(
        "div",
        { class: "theme-live-preview__top" },
        el("span", { style: `color:${t.muted}` }, `jonadavrivera.com${getProjectHref(project)}`),
        el(
          "span",
          {
            class: "theme-live-preview__pill",
            style: `background:${t.accent}24;color:${t.accent};border:1px solid ${t.accent}66`,
          },
          `Plantilla: ${tplMeta.name}`,
        ),
      ),
      el(
        "div",
        {
          class: "theme-live-preview__card",
          style: `background:${t.surface};border-color:${t.accent}33`,
        },
        el("h3", { class: "theme-live-preview__title", style: `color:${t.text}` }, project.title || "Título del proyecto"),
        el(
          "p",
          { class: "theme-live-preview__desc", style: `color:${t.muted}` },
          project.tagline || project.desc || "Aquí aparecerá la propuesta de valor y presentación visual de tu proyecto.",
        ),
        el(
          "div",
          { class: "theme-live-preview__actions" },
          el(
            "span",
            {
              class: "theme-live-preview__btn",
              style: `background:${t.accent};color:${onAccent}`,
            },
            "Botón principal ↗",
          ),
          el(
            "span",
            {
              class: "theme-live-preview__btn",
              style: `background:${t.accentSecondary}24;color:${t.accentSecondary};border:1px solid ${t.accentSecondary}55`,
            },
            "Acento secundario",
          ),
        ),
      ),
    );
  };

  const templateCards = el(
    "div",
    { class: "template-grid" },
    PROJECT_TEMPLATES.map((tpl) =>
      el(
        "button",
        {
          type: "button",
          class: `template-card${activeTemplate === tpl.id ? " active" : ""}`,
          "aria-pressed": String(activeTemplate === tpl.id),
          onclick: () => {
            project.template = tpl.id;
            changed();
            renderEditor(true);
          },
        },
        renderTemplateWireframe(tpl.id),
        el(
          "div",
          { class: "template-card__head" },
          el("strong", {}, tpl.name),
          el("span", { class: "template-card__badge" }, tpl.badge),
        ),
        el("p", { class: "template-card__desc" }, tpl.description),
      ),
    ),
  );

  const presets = el(
    "div",
    { class: "preset-row" },
    PROJECT_THEME_PRESETS.map((preset) =>
      el(
        "button",
        {
          type: "button",
          class: "preset-btn",
          onclick: () => {
            project.theme = { ...preset.theme };
            changed();
            renderEditor(true);
          },
        },
        el(
          "span",
          { class: "preset-swatches", "aria-hidden": "true" },
          el("span", { style: `background:${preset.theme.bg}` }),
          el("span", { style: `background:${preset.theme.accent}` }),
          el("span", { style: `background:${preset.theme.accentSecondary}` }),
        ),
        preset.name,
      ),
    ),
  );

  const colorSpec = [
    ["bg", "Fondo principal"],
    ["surface", "Superficie / Tarjetas"],
    ["accent", "Color de marca (Acento)"],
    ["accentSecondary", "Acento secundario"],
    ["text", "Texto principal"],
    ["muted", "Texto secundario"],
  ];

  const colorFields = el(
    "div",
    { class: "color-grid" },
    colorSpec.map(([key, label]) => {
      const id = `admin-color-${++fieldId}`;
      const picker = el("input", { type: "color", value: theme[key] || DEFAULT_PROJECT_THEME[key], "aria-label": label });
      const hex = el("input", { id, type: "text", value: theme[key] || DEFAULT_PROJECT_THEME[key], placeholder: "#38bdf8" });
      picker.addEventListener("input", () => {
        theme[key] = picker.value;
        hex.value = picker.value;
        paintPreview();
        changed();
      });
      hex.addEventListener("input", () => {
        theme[key] = hex.value.trim();
        if (/^#[0-9a-f]{6}$/i.test(hex.value.trim())) picker.value = hex.value.trim();
        paintPreview();
        changed();
      });
      return el(
        "div",
        { class: "field" },
        el("label", { for: id }, label),
        el("div", { class: "color-input-wrap" }, picker, hex),
      );
    }),
  );

  paintPreview();

  return [
    section(
      "Plantilla de la landing page",
      el("p", { class: "hint", style: "margin-bottom:14px" }, "Elige la arquitectura visual con la que se presentará este proyecto en su propia ruta pública."),
      templateCards,
    ),
    section(
      "Identidad cromática del proyecto",
      el("p", { class: "hint", style: "margin-bottom:10px" }, "Aplica una paleta rápida o personaliza cada color. La página ajusta automáticamente el contraste de botones y elementos."),
      presets,
      colorFields,
      livePreview,
    ),
    section(
      "Encabezado del caso de estudio",
      grid(
        field(project, "tagline", "Subtítulo / Propuesta de valor (Hero)", {
          type: "textarea",
          rows: 3,
          wide: true,
          optional: true,
          placeholder: "Una frase contundente que explique el objetivo y valor del proyecto.",
          after: paintPreview,
        }),
        field(project, "role", "Tu rol en el proyecto", {
          optional: true,
          placeholder: "Desarrollador Full Stack & Arquitecto Mobile",
        }),
        field(project, "client", "Cliente o institución", {
          optional: true,
          placeholder: "Nombre de la organización o producto",
        }),
      ),
    ),
  ];
}

function renderJourneyTab(project) {
  const summary = ensureSummary(project);
  const metrics = Array.isArray(project.metrics) ? project.metrics : [];
  const ensureMetrics = () => {
    if (!Array.isArray(project.metrics)) project.metrics = [];
    return project.metrics;
  };
  const journey = Array.isArray(project.journey) ? project.journey : [];
  const ensureJourney = () => {
    if (!Array.isArray(project.journey)) project.journey = [];
    return project.journey;
  };

  const metricsNode = el("div");
  if (!metrics.length) {
    metricsNode.append(el("p", { class: "empty-blocks", style: "margin-bottom:12px" }, "Sin métricas destacadas todavía. Ejemplo: '6+ años', 'iOS & Android', '99.9% uptime'."));
  }
  metrics.forEach((metric, index) => {
    metricsNode.append(
      el(
        "div",
        { class: "nested-item" },
        grid(
          field(metric, "value", "Valor destacado", { placeholder: "iOS & Android" }),
          field(metric, "label", "Etiqueta", { placeholder: "Base unificada" }),
          field(metric, "detail", "Detalle breve (opcional)", {
            wide: true,
            optional: true,
            placeholder: "Compilación nativa con Flutter",
          }),
        ),
        el(
          "div",
          { class: "actions end" },
          button("↑", () => move(metrics, metric, -1), "secondary", { disabled: index === 0 }),
          button("↓", () => move(metrics, metric, 1), "secondary", { disabled: index === metrics.length - 1 }),
          button(
            "Quitar",
            () => {
              metrics.splice(index, 1);
              changed();
              renderEditor(true);
            },
            "danger",
          ),
        ),
      ),
    );
  });
  metricsNode.append(
    button("+ Agregar métrica o logro", () => {
      ensureMetrics().push({ value: "", label: "", detail: "" });
      changed();
      renderEditor(true);
    }),
  );

  const journeyNode = el("div");
  if (!journey.length) {
    journeyNode.append(
      el("p", { class: "empty-blocks", style: "margin-bottom:12px" }, "Agrega las etapas del camino de trabajo: descubrimiento, arquitectura, desarrollo, despliegue."),
    );
  }
  journey.forEach((step, index) => {
    const deliverablesText = Array.isArray(step.deliverables) ? step.deliverables.join("\n") : "";
    const delivId = `admin-deliv-${++fieldId}`;
    const delivArea = el("textarea", {
      id: delivId,
      rows: 3,
      placeholder: "Un entregable por línea:\nMapa de navegación\nAPI REST en Laravel\nDespliegue en tiendas",
    });
    delivArea.value = deliverablesText;
    delivArea.addEventListener("input", () => {
      const list = delivArea.value
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      if (list.length) step.deliverables = list;
      else delete step.deliverables;
      changed();
    });

    journeyNode.append(
      el(
        "div",
        { class: "block" },
        el(
          "div",
          { class: "block-header" },
          el("strong", {}, `${index + 1}. ${step.phase || step.title || "Etapa del proyecto"}`),
          el(
            "div",
            { class: "actions" },
            button("↑", () => move(journey, step, -1), "secondary", { disabled: index === 0 }),
            button("↓", () => move(journey, step, 1), "secondary", { disabled: index === journey.length - 1 }),
            button(
              "Eliminar fase",
              () => {
                journey.splice(index, 1);
                changed();
                renderEditor(true);
              },
              "danger",
            ),
          ),
        ),
        grid(
          field(step, "phase", "Etapa / Fase", { placeholder: `0${index + 1} · Arquitectura` }),
          field(step, "period", "Momento o duración (opcional)", { optional: true, placeholder: "Semana 1–3 / Fase inicial" }),
          field(step, "title", "Título del hito", { wide: true, placeholder: "Cómo se resolvió esta etapa" }),
          field(step, "description", "Explicación de cómo se realizó", {
            type: "textarea",
            rows: 4,
            wide: true,
            placeholder: "Explica las decisiones técnicas, retos encontrados y cómo avanzó el trabajo.",
          }),
          el(
            "div",
            { class: "field wide" },
            el("label", { for: delivId }, "Entregables de esta fase (uno por línea)"),
            delivArea,
          ),
          imageField(step, "image", "Imagen de apoyo de esta fase (opcional)", "proyectos", { optional: true }),
          field(step, "imageAlt", "Texto alternativo de la imagen (opcional)", { wide: true, optional: true }),
        ),
      ),
    );
  });

  journeyNode.append(
    button(
      "+ Agregar etapa a la trayectoria",
      () => {
        const list = ensureJourney();
        const nextNum = String(list.length + 1).padStart(2, "0");
        list.push({
          id: crypto.randomUUID(),
          phase: `${nextNum} · Nueva fase`,
          title: "",
          period: "",
          description: "",
          deliverables: [],
        });
        changed();
        renderEditor(true);
      },
      "primary",
    ),
  );

  return [
    section(
      "Resumen ejecutivo (Reto, Solución e Impacto)",
      grid(
        field(summary, "challenge", "01 · El reto", {
          type: "textarea",
          rows: 3,
          wide: true,
          optional: true,
          placeholder: "¿Qué problema o necesidad existía al comenzar?",
        }),
        field(summary, "solution", "02 · La solución", {
          type: "textarea",
          rows: 3,
          wide: true,
          optional: true,
          placeholder: "¿Qué arquitectura, diseño o estrategia aplicaste?",
        }),
        field(summary, "impact", "03 · El impacto", {
          type: "textarea",
          rows: 3,
          wide: true,
          optional: true,
          placeholder: "¿Qué resultados, estabilidad o valor entregó en producción?",
        }),
      ),
    ),
    section("Métricas e indicadores destacados", metricsNode),
    section(
      "Camino del trabajo (Trayectoria paso a paso)",
      el("p", { class: "hint", style: "margin-bottom:14px" }, "Se muestra con línea de tiempo animada en GSAP explicando cómo evolucionó el proyecto."),
      journeyNode,
    ),
  ];
}

function renderStack(project) {
  const container = el("div");
  const draw = () => {
    container.replaceChildren();
    const known = [...new Set(state.techGroups.flatMap((g) => g.items.map((i) => i.name)))];
    const names = [...new Set([...known, ...project.stack])];
    const chips = el("div", { class: "chips" });
    for (const name of names) {
      chips.append(
        el(
          "span",
          { class: "chip" },
          checkbox(name, project.stack.includes(name), (checked) => {
            if (checked) {
              if (!project.stack.includes(name)) project.stack.push(name);
            } else {
              project.stack = project.stack.filter((item) => item !== name);
            }
            changed();
            renderEditor(true);
          }),
        ),
      );
    }
    const custom = el("input", {
      type: "text",
      placeholder: "Ej. GSAP, React 19, HTML5",
      "aria-label": "Agregar otra tecnología al proyecto",
    });
    const add = () => {
      const value = custom.value.trim();
      if (!value) return;
      if (!project.stack.includes(value)) project.stack.push(value);
      changed();
      renderEditor(true);
    };
    custom.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        add();
      }
    });
    container.append(
      chips,
      el("div", { class: "inline-add" }, custom, button("Agregar tecnología", add)),
      el("p", { class: "hint" }, "Selecciona tecnologías del catálogo o añade nuevas. Se vinculan automáticamente con sus iconos."),
    );
  };
  draw();
  return container;
}

function renderTechDetails(project) {
  const details = Array.isArray(project.techDetails) ? project.techDetails : [];
  const ensureDetails = () => {
    if (!Array.isArray(project.techDetails)) project.techDetails = [];
    return project.techDetails;
  };
  const container = el("div");

  const syncFromStack = () => {
    const list = ensureDetails();
    const existing = new Set(list.map((d) => d.name.trim().toLowerCase()));
    let added = 0;
    for (const name of project.stack) {
      if (!existing.has(name.trim().toLowerCase())) {
        list.push({ name, role: "" });
        added++;
      }
    }
    if (added > 0) {
      changed();
      renderEditor(true);
    }
  };

  if (!details.length) {
    container.append(
      el(
        "p",
        { class: "empty-blocks", style: "margin-bottom:12px" },
        "Opcional: explica para qué se utilizó cada tecnología en este proyecto (se muestra en tarjetas enriquecidas en la landing).",
      ),
    );
  }

  details.forEach((item, index) => {
    container.append(
      el(
        "div",
        { class: "nested-item" },
        grid(
          field(item, "name", "Tecnología", { placeholder: "GSAP / Laravel / Flutter" }),
          field(item, "role", "¿Cómo se usó en este proyecto?", {
            placeholder: "Coreografía de scroll y animaciones fluidas de la trayectoria.",
          }),
        ),
        el(
          "div",
          { class: "actions end" },
          button("↑", () => move(details, item, -1), "secondary", { disabled: index === 0 }),
          button("↓", () => move(details, item, 1), "secondary", { disabled: index === details.length - 1 }),
          button(
            "Quitar",
            () => {
              details.splice(index, 1);
              changed();
              renderEditor(true);
            },
            "danger",
          ),
        ),
      ),
    );
  });

  container.append(
    el(
      "div",
      { class: "actions" },
      button("Importar desde el stack seleccionado", syncFromStack, "secondary"),
      button("+ Agregar explicación", () => {
        ensureDetails().push({ name: "", role: "" });
        changed();
        renderEditor(true);
      }),
    ),
  );

  return container;
}

function renderLinks(project) {
  const container = el("div");
  project.links.forEach((link, index) => {
    container.append(
      el(
        "div",
        { class: "nested-item" },
        grid(
          field(link, "label", "Etiqueta", { placeholder: "Visitar sitio" }),
          field(link, "href", "URL", { placeholder: "https://..." }),
        ),
        el(
          "div",
          { class: "actions end" },
          button("↑", () => move(project.links, link, -1), "secondary", {
            disabled: index === 0,
            "aria-label": "Subir enlace",
          }),
          button("↓", () => move(project.links, link, 1), "secondary", {
            disabled: index === project.links.length - 1,
            "aria-label": "Bajar enlace",
          }),
          button(
            "Quitar enlace",
            () => {
              project.links.splice(index, 1);
              changed();
              renderEditor(true);
            },
            "danger",
          ),
        ),
      ),
    );
  });
  container.append(
    button("+ Agregar enlace", () => {
      project.links.push({ label: "", href: "" });
      changed();
      renderEditor(true);
    }),
  );
  return container;
}

function renderPreview(project) {
  const article = el("div", { class: "blog-preview" });
  const blocks = project.caseStudy || [];
  if (!blocks.length) article.append(el("p", { class: "hint" }, "Agrega bloques para ver la historia."));
  for (const block of blocks) {
    if (block.type === "heading") article.append(el("h2", {}, block.text));
    else if (block.type === "paragraph") article.append(el("p", { class: "paragraph" }, block.text));
    else if (block.type === "callout") {
      article.append(
        el(
          "blockquote",
          { style: "border-left:3px solid #38bdf8;padding:10px 14px;background:#101829;border-radius:6px" },
          block.title ? el("strong", { style: "display:block;margin-bottom:4px" }, block.title) : null,
          el("p", { style: "margin:0;white-space:pre-wrap" }, block.text),
        ),
      );
    } else if (block.type === "image") {
      const src = safeImage(block.src);
      article.append(
        el(
          "figure",
          {},
          src ? el("img", { src, alt: block.alt }) : el("p", { class: "hint" }, "Imagen pendiente"),
          block.caption ? el("figcaption", {}, block.caption) : null,
        ),
      );
    } else if (block.type === "code") {
      article.append(el("pre", {}, el("code", {}, block.code)));
    }
  }
  return article;
}

async function uploadProjectImages(files) {
  const urls = [];
  for (const file of files) {
    if (file.size > 10 * 1024 * 1024) {
      throw new Error("La imagen debe pesar como máximo 10 MB.");
    }
    uploading++;
    window.__portfolioAdminWriting = Date.now();
    updateStatus();
    try {
      const base64 = await readAsBase64(file);
      const result = await request("upload-image", {
        folder: "proyectos",
        filename: file.name,
        base64,
      });
      urls.push(result.url);
    } finally {
      uploading--;
      window.__portfolioAdminWriting = Date.now();
      updateStatus();
    }
  }
  return urls;
}

function renderGallery(project) {
  const gallery = Array.isArray(project.gallery) ? project.gallery : [];
  const ensureGallery = () => {
    if (!Array.isArray(project.gallery)) project.gallery = [];
    return project.gallery;
  };
  const container = el("section", { class: "editor-section" });
  container.append(
    el(
      "div",
      { class: "section-heading" },
      el(
        "div",
        {},
        el("h2", {}, "Galería visual del proyecto"),
        el(
          "p",
          { class: "hint" },
          "Imágenes adicionales a la portada. Cada una se amplía en lightbox y puede incluir su descripción formal.",
        ),
      ),
    ),
  );

  const multiId = `admin-field-${++fieldId}`;
  const multiInput = el("input", {
    id: multiId,
    type: "file",
    accept: ".png,.jpg,.jpeg,.webp,.gif,.avif,.svg",
    multiple: true,
  });
  multiInput.addEventListener("change", async () => {
    const files = [...(multiInput.files || [])];
    if (!files.length) return;
    try {
      const urls = await uploadProjectImages(files);
      const list = ensureGallery();
      for (const src of urls) list.push({ src, alt: project.imageAlt || project.title || "", caption: "" });
      changed();
      renderEditor(true);
      setStatus("Imágenes de la galería subidas. Guarda los cambios para publicarlas.");
    } catch (error) {
      setStatus(error.message, true);
      multiInput.value = "";
    }
  });
  container.append(
    el("div", { class: "field" }, el("label", { for: multiId }, "Subir varias imágenes a la vez"), multiInput),
  );

  if (!gallery.length) {
    container.append(el("p", { class: "empty-blocks", style: "margin-bottom:12px" }, "Esta galería todavía no tiene imágenes."));
  }

  gallery.forEach((item, index) => {
    container.append(
      el(
        "div",
        { class: "block gallery-item" },
        el(
          "div",
          { class: "block-header" },
          el("strong", {}, `Imagen ${index + 1}`),
          el(
            "div",
            { class: "actions" },
            button("↑", () => move(gallery, item, -1), "secondary", { disabled: index === 0 }),
            button("↓", () => move(gallery, item, 1), "secondary", { disabled: index === gallery.length - 1 }),
            button(
              "Eliminar",
              () => {
                gallery.splice(index, 1);
                changed();
                renderEditor(true);
              },
              "danger",
            ),
          ),
        ),
        grid(
          imageField(item, "src", "Ruta de la imagen", "proyectos"),
          field(item, "alt", "Texto alternativo"),
          field(item, "caption", "Descripción", {
            type: "textarea",
            wide: true,
            rows: 3,
            placeholder: "Describe el contenido de la captura, lo realizado y cómo se construyó.",
          }),
        ),
      ),
    );
  });

  container.append(
    el(
      "div",
      { class: "actions add-blocks" },
      button("+ Agregar imagen", () => {
        ensureGallery().push({ src: "", alt: project.imageAlt || "", caption: "" });
        changed();
        renderEditor(true);
      }),
    ),
  );

  return container;
}

function renderBlocks(project) {
  const blocks = project.caseStudy || [];
  const add = (type) => {
    if (!project.caseStudy) project.caseStudy = [];
    const id = crypto.randomUUID();
    const block =
      type === "heading"
        ? { id, type, text: "" }
        : type === "paragraph"
          ? { id, type, text: "" }
          : type === "callout"
            ? { id, type, title: "Nota técnica", text: "" }
            : type === "image"
              ? { id, type, src: "", alt: "" }
              : { id, type: "code", language: "ts", code: "" };
    project.caseStudy.push(block);
    preview = false;
    changed();
    renderEditor(true);
    const nodes = editor.querySelectorAll(".story-block");
    const last = nodes[nodes.length - 1];
    last?.scrollIntoView({ behavior: "smooth", block: "center" });
    last?.querySelector("input, textarea")?.focus({ preventScroll: true });
  };

  const container = el(
    "section",
    { class: "editor-section" },
    el(
      "div",
      { class: "section-heading" },
      el("div", {}, el("h2", {}, "Notas técnicas e historia adicional"), el("p", { class: "hint" }, "Bloques libres para profundizar en arquitectura, fragmentos de código, notas destacadas o diagramas.")),
      button(preview ? "Editar bloques" : "Vista previa", () => {
        preview = !preview;
        renderEditor(true);
      }),
    ),
  );

  if (preview) {
    container.append(renderPreview(project));
    return container;
  }

  if (!blocks.length) container.append(el("p", { class: "empty-blocks", style: "margin-bottom:12px" }, "Esta historia todavía no tiene bloques adicionales."));

  blocks.forEach((block, index) => {
    const names = {
      heading: "Subtítulo",
      paragraph: "Texto",
      callout: "Nota destacada",
      image: "Imagen",
      code: "Código",
    };
    const node = el(
      "div",
      { class: "block story-block" },
      el(
        "div",
        { class: "block-header" },
        el("strong", {}, `${index + 1}. ${names[block.type] || block.type}`),
        el(
          "div",
          { class: "actions" },
          button("↑", () => move(blocks, block, -1), "secondary", { disabled: index === 0 }),
          button("↓", () => move(blocks, block, 1), "secondary", { disabled: index === blocks.length - 1 }),
          button(
            "Eliminar",
            () => {
              blocks.splice(index, 1);
              changed();
              renderEditor(true);
            },
            "danger",
          ),
        ),
      ),
    );

    if (block.type === "heading") {
      node.append(field(block, "text", "Subtítulo", { placeholder: "Arquitectura de despliegue" }));
    } else if (block.type === "paragraph") {
      node.append(field(block, "text", "Texto", { type: "textarea", rows: 5 }));
    } else if (block.type === "callout") {
      node.append(
        field(block, "title", "Título de la nota (opcional)", { optional: true, placeholder: "Decisión de ingeniería" }),
        field(block, "text", "Contenido destacado", { type: "textarea", rows: 4 }),
      );
    } else if (block.type === "image") {
      node.append(
        grid(
          imageField(block, "src", "Imagen", "proyectos"),
          field(block, "alt", "Texto alternativo"),
          field(block, "caption", "Pie de foto (opcional)", { optional: true }),
        ),
      );
    } else if (block.type === "code") {
      node.append(
        field(block, "language", "Lenguaje", { list: "code-languages", placeholder: "ts" }),
        field(block, "code", "Código", { type: "textarea", rows: 8, code: true }),
      );
    }
    container.append(node);
  });

  container.append(
    el(
      "div",
      { class: "actions add-blocks" },
      button("+ Subtítulo", () => add("heading")),
      button("+ Texto", () => add("paragraph")),
      button("+ Nota destacada", () => add("callout")),
      button("+ Imagen", () => add("image")),
      button("+ Código", () => add("code")),
    ),
  );
  return container;
}

function renderSeoTab(project) {
  const seo = ensureSeo(project);
  const previewBox = el("div", { class: "seo-preview" });
  const paintSeo = () => {
    const href = getProjectHref(project);
    const title = seo.title?.trim() || `${project.title || "Proyecto"} — Caso de Estudio | Jonathan Rivera`;
    const desc =
      seo.description?.trim() ||
      project.tagline?.trim() ||
      project.desc ||
      "Descripción del proyecto en buscadores.";
    previewBox.replaceChildren(
      el("div", { class: "seo-preview__url" }, `${SITE_URL}${href}`),
      el("h3", { class: "seo-preview__title" }, title),
      el("p", { class: "seo-preview__desc" }, desc),
    );
  };

  const kwId = `admin-kw-${++fieldId}`;
  const kwInput = el("input", {
    id: kwId,
    type: "text",
    value: Array.isArray(seo.keywords) ? seo.keywords.join(", ") : "",
    placeholder: "Laravel, Flutter, Caso de estudio, Desarrollo Web",
  });
  kwInput.addEventListener("input", () => {
    const list = kwInput.value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    if (list.length) seo.keywords = list;
    else delete seo.keywords;
    changed();
  });

  paintSeo();

  return [
    section(
      "Posicionamiento SEO y ruta dedicada",
      el("p", { class: "hint", style: "margin-bottom:14px" }, `Cada proyecto genera su propia página estática en ${getProjectHref(project)} con Open Graph, canonical, datos estructurados JSON-LD y entrada automática en /sitemap.xml.`),
      previewBox,
      grid(
        field(project, "route", "Slug / Ruta pública", {
          placeholder: "/mi-proyecto",
          hint: `URL final generada: ${SITE_URL}${getProjectHref(project)}`,
          after: paintSeo,
        }),
        field(project, "id", "ID interno", {
          placeholder: "mi-proyecto",
        }),
        field(seo, "title", "Meta título SEO (opcional, ideal 50–60 caracteres)", {
          wide: true,
          optional: true,
          placeholder: `${project.title || "Proyecto"} — Caso de Estudio | Jonathan Rivera`,
          after: paintSeo,
        }),
        field(seo, "description", "Meta descripción SEO (opcional, ideal 140–160 caracteres)", {
          type: "textarea",
          rows: 3,
          wide: true,
          optional: true,
          placeholder: "Resumen claro para Google y redes sociales destacando tecnologías y resultado.",
          after: paintSeo,
        }),
        el(
          "div",
          { class: "field wide" },
          el("label", { for: kwId }, "Palabras clave (separadas por coma)"),
          kwInput,
          el("small", { class: "hint" }, "Si se deja vacío, se usan automáticamente las tecnologías y la categoría del proyecto."),
        ),
      ),
    ),
  ];
}

function renderProject(p) {
  const auto = newProjects.get(p);

  const subtabs = el(
    "nav",
    { class: "project-subtabs", role: "tablist", "aria-label": "Secciones del proyecto" },
    PROJECT_SUBTABS.map(([id, label]) =>
      el(
        "button",
        {
          type: "button",
          role: "tab",
          class: projectSubtab === id ? "active" : "",
          "aria-selected": String(projectSubtab === id),
          onclick: () => {
            richEditor?.sync();
            projectSubtab = id;
            persistSession();
            renderEditor(true);
          },
        },
        label,
      ),
    ),
  );

  if (projectSubtab === "design") {
    return [subtabs, ...renderDesignTab(p)];
  }
  if (projectSubtab === "journey") {
    return [subtabs, ...renderJourneyTab(p)];
  }
  if (projectSubtab === "tech") {
    return [
      subtabs,
      section("Stack del proyecto", renderStack(p)),
      section("Explicación por tecnología (Landing)", renderTechDetails(p)),
    ];
  }
  if (projectSubtab === "media") {
    return [
      subtabs,
      section(
        "Imagen principal (Hero)",
        grid(
          imageField(p, "image", "Ruta de la imagen principal", "proyectos"),
          field(p, "imageAlt", "Texto alternativo", { wide: true }),
          field(p, "imageCaption", "Descripción formal de la portada", {
            type: "textarea",
            wide: true,
            rows: 3,
            placeholder: "Describe el contenido de la imagen principal, lo realizado y su propósito.",
          }),
        ),
      ),
      renderGallery(p),
      renderBlocks(p),
    ];
  }
  if (projectSubtab === "seo") {
    return [subtabs, ...renderSeoTab(p)];
  }

  // Subtab: general
  const title = field(p, "title", "Título", {
    wide: true,
    after: (value) => {
      if (!auto) return;
      const slug = slugify(value) || "nuevo-proyecto";
      if (auto.id) p.id = uniqueValue(slug, state.projects, "id", p);
      if (auto.route) {
        p.route = uniqueValue(`/${slug}`, state.projects, "route", p);
      }
      if (auto.shortTitle) p.shortTitle = value;
      editor.querySelectorAll("[data-sync]").forEach((wrapper) => {
        const input = wrapper.querySelector("input");
        if (input) input.value = p[wrapper.dataset.sync];
      });
    },
  });
  title.setAttribute("data-project-title", "");

  const synced = (key, label, options = {}) => {
    const wrapper = field(p, key, label, {
      ...options,
      after: () => {
        if (auto) auto[key] = false;
      },
    });
    wrapper.dataset.sync = key;
    return wrapper;
  };

  return [
    subtabs,
    section(
      "Información general",
      grid(
        title,
        synced("shortTitle", "Título corto"),
        field(p, "featured", "Sección del portafolio", {
          type: "select",
          initial: String(p.featured !== false),
          choices: [
            ["true", "Proyectos destacados"],
            ["false", "Proyectos restantes"],
          ],
          set: (value) => {
            p.featured = value === "true";
          },
          after: () => renderEditor(true),
        }),
        field(p, "priority", "Prioridad (orden)", {
          type: "number",
          step: "1",
          placeholder: "0",
          hint: "Entre mayor sea el número, más arriba se muestra (ej. 10 va antes que 5).",
          set: (value) => {
            const trimmed = String(value ?? "").trim();
            if (trimmed === "") {
              delete p.priority;
              return;
            }
            const parsed = Number(trimmed);
            if (Number.isFinite(parsed)) {
              p.priority = parsed;
            }
          },
        }),
        synced("id", "ID"),
        synced("route", "Ruta del proyecto", {
          placeholder: "/mi-proyecto",
          hint: `Landing pública: ${getProjectHref(p)}`,
        }),
        field(p, "filter", "Filtro", {
          type: "select",
          choices: [
            ["web", "Web"],
            ["movil", "Móvil"],
            ["plataforma", "Plataforma"],
          ],
        }),
        field(p, "period", "Periodo", { placeholder: "2026" }),
        field(p, "category", "Categoría"),
        field(p, "level", "Nivel o estado"),
        richDescriptionField(p),
        field(p, "learn", "Aprendizaje clave (se destaca en la landing)", { type: "textarea", wide: true }),
      ),
    ),
    section("Enlaces externos", renderLinks(p)),
    el(
      "details",
      { class: "editor-section", open: editor.querySelector("details")?.open || undefined },
      el("summary", {}, "Textos de la tarjeta del inicio y datos adicionales"),
      grid(
        field(p, "index", "Índice", { placeholder: "01" }),
        field(p, "meta", "Metadatos de la tarjeta", { placeholder: "01 · Web · 2026" }),
        field(p, "text", "Texto breve de la tarjeta", { type: "textarea", wide: true }),
        field(p, "learnShort", "Aprendizaje breve", { wide: true }),
        el(
          "div",
          { class: "wide" },
          checkbox("Marcar como proyecto actual", Boolean(p.current), (checked) => {
            if (checked) p.current = true;
            else delete p.current;
            changed();
          }),
        ),
      ),
    ),
  ];
}

function renderTech(group) {
  const items = group.items.map((item, index) => {
    let previousName = item.name;
    const nameField = field(item, "name", "Nombre", {
      onfocus: (input) => {
        previousName = input.value;
      },
      onchange: (input) => {
        const nextName = input.value.trim();
        if (previousName && nextName && previousName !== nextName) {
          for (const project of state.projects) {
            project.stack = [...new Set(project.stack.map((name) => (name === previousName ? nextName : name)))];
          }
          item.name = nextName;
          input.value = nextName;
          changed();
        }
        previousName = item.name;
      },
    });

    return el(
      "div",
      { class: "nested-item" },
      grid(
        nameField,
        field(item, "kind", "Representación", {
          type: "select",
          choices: [
            ["", "Imagen"],
            ["react", "Logotipo de React"],
            ["text", "Solo texto"],
          ],
          set: (value) => {
            if (value) item.kind = value;
            else delete item.kind;
          },
          after: () => renderEditor(true),
        }),
        !item.kind ? imageField(item, "icon", "Icono", "iconos", { optional: true }) : null,
      ),
      el(
        "div",
        { class: "actions end" },
        button("↑", () => move(group.items, item, -1), "secondary", { disabled: index === 0 }),
        button("↓", () => move(group.items, item, 1), "secondary", { disabled: index === group.items.length - 1 }),
        button(
          "Quitar tecnología",
          () => {
            group.items.splice(index, 1);
            changed();
            renderEditor(true);
          },
          "danger",
        ),
      ),
    );
  });

  return [
    section("Grupo de tecnologías", grid(field(group, "title", "Título"), field(group, "id", "ID"))),
    section(
      "Tecnologías del grupo",
      items,
      button("+ Agregar tecnología", () => {
        group.items.push({ name: "", kind: "text" });
        changed();
        renderEditor(true);
        const inputs = editor.querySelectorAll(".nested-item");
        inputs[inputs.length - 1]?.querySelector("input")?.focus();
      }),
    ),
  ];
}

function renderCertificate(cert) {
  return [
    section(
      "Información del certificado",
      grid(
        field(cert, "title", "Título", { wide: true }),
        field(cert, "id", "ID"),
        field(cert, "issuer", "Institución"),
        field(cert, "description", "Descripción", { type: "textarea", wide: true }),
        imageField(cert, "image", "Imagen del certificado", "certificados"),
        field(cert, "alt", "Texto alternativo", { wide: true }),
      ),
    ),
  ];
}

let renderedItem = null;

function renderEditor(preserveScroll = false) {
  destroyRichEditor();
  const scroll = window.scrollY;
  const item = state ? selected[tab] : null;
  if (renderedItem !== item) {
    preview = false;
    editor.replaceChildren();
  }
  renderedItem = item;

  if (!item) {
    editor.replaceChildren(el("p", { class: "hint" }, "Selecciona o crea un elemento para comenzar."));
    return;
  }

  let content;
  if (tab === "projects") {
    content = renderProject(item);
  } else if (tab === "techGroups") {
    content = renderTech(item);
  } else {
    content = renderCertificate(item);
  }
  editor.replaceChildren(editorHeader(item), ...content);
  mountRichEditor();
  if (preserveScroll) window.scrollTo(0, scroll);
}

function render() {
  renderSidebar();
  renderEditor();
  updateStatus();
}

function setBusy(busy) {
  layout.inert = busy;
  document.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.disabled = busy;
  });
}

function cleanProjectForSave(project) {
  const next = { ...project };
  if (
    next.priority !== undefined &&
    (typeof next.priority !== "number" || !Number.isFinite(next.priority))
  ) {
    delete next.priority;
  }
  if (Array.isArray(next.gallery)) {
    next.gallery = next.gallery.filter((item) => item?.src);
  }
  if (Array.isArray(next.metrics)) {
    next.metrics = next.metrics.filter((item) => item?.value?.trim() || item?.label?.trim());
  }
  if (Array.isArray(next.journey)) {
    next.journey = next.journey.filter(
      (step) => step?.title?.trim() || step?.description?.trim() || step?.phase?.trim(),
    );
  }
  if (Array.isArray(next.techDetails)) {
    next.techDetails = next.techDetails.filter((item) => item?.name?.trim() || item?.role?.trim());
  }
  if (next.summary && !next.summary.challenge?.trim() && !next.summary.solution?.trim() && !next.summary.impact?.trim()) {
    delete next.summary;
  }
  if (next.seo && !next.seo.title?.trim() && !next.seo.description?.trim() && !(next.seo.keywords?.length)) {
    delete next.seo;
  }
  return next;
}

async function save() {
  richEditor?.sync();
  if (!state || saving || uploading || !isDirty()) return;
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  richEditor?.sync();

  saving = true;
  setBusy(true);
  setStatus("Guardando...");
  window.__portfolioAdminWriting = Date.now();
  try {
    const payload = {
      ...state,
      projects: state.projects.map(cleanProjectForSave),
      revision,
    };
    const result = await request("save-all", payload);
    const indices = Object.fromEntries(
      Object.keys(selected).map((key) => [key, state[key].indexOf(selected[key])]),
    );
    const selectedProjects = selected.projects;
    state = {
      projects: result.projects,
      techGroups: result.techGroups,
      certificates: result.certificates,
    };
    selected.projects =
      state.projects.find((p) => p.id === selectedProjects?.id) || state.projects[0] || null;
    for (const key of ["techGroups", "certificates"]) {
      selected[key] = state[key][indices[key]] || state[key][0] || null;
    }
    revision = result.revision;
    baseline = JSON.stringify(state);
    window.__portfolioAdminWriting = Date.now();
    persistSession();
    renderSidebar();
    renderEditor(true);
    setStatus("Guardado en disco ✓");
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    saving = false;
    setBusy(false);
    updateStatus();
  }
}

async function load(discard = false) {
  let session = null;
  try {
    session = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
  } catch {}

  const result = await request("state");
  state = {
    projects: result.projects,
    techGroups: result.techGroups,
    certificates: result.certificates,
  };
  baseline = JSON.stringify(state);
  revision = result.revision;
  token = result.token;

  let restored = false;
  if (!discard && session?.draft) {
    state = session.draft;
    revision = session.revision;
    restored = isDirty();
  }
  if (session && labels[session.tab]) tab = session.tab;
  if (session && PROJECT_SUBTABS.some(([id]) => id === session.projectSubtab)) {
    projectSubtab = session.projectSubtab;
  }

  for (const key of Object.keys(selected)) {
    selected[key] = state[key][session?.indices?.[key] || 0] || state[key][0] || null;
  }
  if (discard) {
    sessionStorage.removeItem(STORAGE_KEY);
  }
  persistSession();
  render();
  if (restored) {
    setStatus(
      revision !== result.revision
        ? "Se recuperó un borrador, pero los archivos cambiaron en disco. Revisa tus cambios antes de descartar el borrador."
        : "Se recuperaron los cambios sin guardar.",
      revision !== result.revision,
    );
  } else {
    setStatus("");
  }
}

document.querySelectorAll("[data-tab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    tab = btn.dataset.tab;
    persistSession();
    render();
  });
});

saveButton.addEventListener("click", save);
discardButton.addEventListener("click", async () => {
  if (!window.confirm("¿Descartar los cambios sin guardar y cargar los archivos actuales?")) return;
  try {
    await load(true);
  } catch (error) {
    setStatus(error.message, true);
  }
});

document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
    event.preventDefault();
    save();
  }
});

window.addEventListener("beforeunload", (event) => {
  if (!isDirty() && !uploading) return;
  persistSession();
  let stored = false;
  try {
    stored = Boolean(JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null")?.draft);
  } catch {}
  if (!stored || uploading) {
    event.preventDefault();
    event.returnValue = "";
  }
});

load().catch((error) => {
  editor.replaceChildren(el("p", { class: "error" }, `No se pudo cargar el administrador: ${error.message}`));
  setStatus(error.message, true);
});
