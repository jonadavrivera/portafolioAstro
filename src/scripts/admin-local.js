// @ts-nocheck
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
    el("label", { for: id }, "Descripción"),
    textarea,
    el(
      "small",
      { class: "hint" },
      "Puedes insertar imágenes con el botón de imagen, arrastrarlas al editor o pegarlas. Se guardan en public/images/proyectos.",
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

const STORAGE_KEY = "portfolio-local-admin-v1";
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
    const session = { tab, indices };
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
          el("span", {}, itemTitle(item)),
          tab === "techGroups"
            ? el("small", {}, `${item.items.length}`)
            : tab === "certificates"
              ? el("small", {}, item.issuer || "")
              : null,
        ),
      );
    }
  };

  if (tab === "projects") {
    const featured = state.projects.filter((p) => p.featured !== false);
    const rest = state.projects.filter((p) => p.featured === false);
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
    caseStudy: [],
  };
  state.projects.push(project);
  newProjects.set(project, { id: true, route: true, shortTitle: true });
  selected.projects = project;
  changed();
  render();
  const title = editor.querySelector('[data-project-title] input');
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
      ? (p) => (p.featured !== false) === (item.featured !== false)
      : () => true;
  const group = list.filter(sameGroup);
  const index = group.indexOf(item);

  return el(
    "div",
    { class: "editor-header" },
    el("div", {}, el("p", { class: "eyebrow" }, labels[tab]), el("h1", {}, itemTitle(item))),
    el(
      "div",
      { class: "actions" },
      button("↑ Subir", () => move(list, item, -1, sameGroup), "secondary", {
        disabled: index <= 0,
        "aria-label": "Mover elemento hacia arriba",
      }),
      button("↓ Bajar", () => move(list, item, 1, sameGroup), "secondary", {
        disabled: index < 0 || index >= group.length - 1,
        "aria-label": "Mover elemento hacia abajo",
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
          }),
        ),
      );
    }
    const custom = el("input", {
      type: "text",
      placeholder: "Ej. React 19",
      "aria-label": "Agregar otra tecnología al proyecto",
    });
    const add = () => {
      const value = custom.value.trim();
      if (!value) return;
      if (!project.stack.includes(value)) project.stack.push(value);
      changed();
      draw();
      container.querySelector("input[type=text]")?.focus();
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
      el("p", { class: "hint" }, "Puedes seleccionar tecnologías del catálogo o agregar una específica para este proyecto."),
    );
  };
  draw();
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
    else if (block.type === "image") {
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
        el("h2", {}, "Galería"),
        el(
          "p",
          { class: "hint" },
          "Además de la imagen principal. Cada imagen puede llevar una descripción formal del contenido, de lo realizado y de cómo se hizo.",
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
    el(
      "div",
      { class: "field" },
      el("label", { for: multiId }, "Subir varias imágenes"),
      multiInput,
    ),
  );

  if (!gallery.length) {
    container.append(el("p", { class: "empty-blocks" }, "Esta galería todavía no tiene imágenes."));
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
            button("↑", () => move(gallery, item, -1), "secondary", {
              disabled: index === 0,
              "aria-label": `Subir imagen ${index + 1}`,
            }),
            button("↓", () => move(gallery, item, 1), "secondary", {
              disabled: index === gallery.length - 1,
              "aria-label": `Bajar imagen ${index + 1}`,
            }),
            button(
              "Eliminar",
              () => {
                gallery.splice(index, 1);
                changed();
                renderEditor(true);
              },
              "danger",
              { "aria-label": `Eliminar imagen ${index + 1}` },
            ),
          ),
        ),
        grid(
          imageField(item, "src", "Ruta de la imagen", "proyectos"),
          field(item, "alt", "Texto alternativo"),
          field(item, "caption", "Descripción", {
            type: "textarea",
            wide: true,
            rows: 4,
            placeholder: "Describa el contenido de la imagen, lo realizado y el procedimiento aplicado.",
            hint: "Texto formal que se muestra debajo de la imagen al abrir el proyecto.",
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
          : type === "image"
            ? { id, type, src: "", alt: "" }
            : { id, type: "code", language: "ts", code: "" };
    project.caseStudy.push(block);
    preview = false;
    changed();
    renderEditor(true);
    const nodes = editor.querySelectorAll(".block");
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
      el("div", {}, el("h2", {}, "Historia del proyecto"), el("p", { class: "hint" }, "Cuenta paso a paso cómo se hizo, con texto, imágenes y código.")),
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

  if (!blocks.length) container.append(el("p", { class: "empty-blocks" }, "Esta historia todavía no tiene bloques."));

  blocks.forEach((block, index) => {
    const names = { heading: "Subtítulo", paragraph: "Texto", image: "Imagen", code: "Código" };
    const node = el(
      "div",
      { class: "block" },
      el(
        "div",
        { class: "block-header" },
        el("strong", {}, `${index + 1}. ${names[block.type] || block.type}`),
        el(
          "div",
          { class: "actions" },
          button("↑", () => move(blocks, block, -1), "secondary", {
            disabled: index === 0,
            "aria-label": `Subir bloque ${index + 1}`,
          }),
          button("↓", () => move(blocks, block, 1), "secondary", {
            disabled: index === blocks.length - 1,
            "aria-label": `Bajar bloque ${index + 1}`,
          }),
          button(
            "Eliminar",
            () => {
              blocks.splice(index, 1);
              changed();
              renderEditor(true);
            },
            "danger",
            { "aria-label": `Eliminar bloque ${index + 1}` },
          ),
        ),
      ),
    );

    if (block.type === "heading") {
      node.append(field(block, "text", "Subtítulo", { placeholder: "Arquitectura" }));
    } else if (block.type === "paragraph") {
      node.append(field(block, "text", "Texto", { type: "textarea", rows: 5 }));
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
      button("+ Imagen", () => add("image")),
      button("+ Código", () => add("code")),
    ),
  );
  return container;
}

function renderProject(p) {
  const auto = newProjects.get(p);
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
        synced("id", "ID"),
        synced("route", "Ruta", { placeholder: "/mi-proyecto" }),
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
        field(p, "learn", "Aprendizaje", { type: "textarea", wide: true }),
      ),
    ),
    section(
      "Imagen principal",
      grid(
        imageField(p, "image", "Ruta de la imagen", "proyectos"),
        field(p, "imageAlt", "Texto alternativo", { wide: true }),
        field(p, "imageCaption", "Descripción", {
          type: "textarea",
          wide: true,
          rows: 4,
          placeholder: "Describa el contenido de la imagen, lo realizado y el procedimiento aplicado.",
          hint: "Texto formal que se muestra debajo de la imagen principal al abrir el proyecto.",
        }),
      ),
    ),
    renderGallery(p),
    section("Tecnologías", renderStack(p)),
    section("Enlaces", renderLinks(p)),
    el(
      "details",
      { class: "editor-section", open: editor.querySelector("details")?.open || undefined },
      el("summary", {}, "Textos de la tarjeta y datos adicionales"),
      grid(
        field(p, "index", "Índice", { placeholder: "01" }),
        field(p, "meta", "Metadatos de la tarjeta", { placeholder: "01 · Web · 2026" }),
        field(p, "text", "Texto de la tarjeta", { type: "textarea", wide: true }),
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
    renderBlocks(p),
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
        button("↑", () => move(group.items, item, -1), "secondary", {
          disabled: index === 0,
          "aria-label": "Subir tecnología",
        }),
        button("↓", () => move(group.items, item, 1), "secondary", {
          disabled: index === group.items.length - 1,
          "aria-label": "Bajar tecnología",
        }),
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

async function save() {
  richEditor?.sync();
  if (!state || saving || uploading || !isDirty()) return;
  // Confirma cualquier cambio de nombre pendiente antes de guardar.
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  richEditor?.sync();

  saving = true;
  setBusy(true);
  setStatus("Guardando...");
  window.__portfolioAdminWriting = Date.now();
  try {
    const payload = {
      ...state,
      projects: state.projects.map((project) => ({
        ...project,
        gallery: Array.isArray(project.gallery)
          ? project.gallery.filter((item) => item?.src)
          : project.gallery,
      })),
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
