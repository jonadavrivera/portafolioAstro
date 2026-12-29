// @ts-nocheck
import { Jodit } from "jodit";
import "jodit/es2021/jodit.min.css";
import "jodit/esm/plugins/all.js";

const buttons = [
  "bold", "italic", "underline", "strikethrough", "|",
  "paragraph", "ul", "ol", { name: "align", tooltip: "Alineación" }, "|",
  "link", "image", "table", "hr", "|",
  "brush", "fontsize", "eraser", "|",
  "undo", "redo", "source", "fullsize",
];

function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function plainToHtml(text) {
  if (!text) return "";
  return String(text)
    .split(/\n{2,}/)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

function cleanHtml(html) {
  const doc = new DOMParser().parseFromString(String(html ?? ""), "text/html");
  doc.querySelectorAll("[data-cursor-ref]").forEach((node) => node.removeAttribute("data-cursor-ref"));
  return doc.body.innerHTML.replace(/\uFEFF/g, "");
}

function htmlToText(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("br").forEach((node) => node.replaceWith("\n"));
  doc.querySelectorAll("p, div, h1, h2, h3, h4, h5, h6, li, blockquote, pre, tr, figure, figcaption").forEach(
    (node) => node.append("\n"),
  );
  return (doc.body.textContent || "")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

const activeEditors = new WeakMap();

export function createRichEditor(textarea, project, { upload, onChange, onError, onUploadState }) {
  let instance = null;
  let destroyed = false;
  let ready = false;
  let interacted = false;
  const initial = cleanHtml(project.descHtml ?? plainToHtml(project.desc));
  textarea.value = initial;
  let lastHtml = initial;

  function store(value) {
    const html = cleanHtml(value);
    if (html === lastHtml) return;
    lastHtml = html;
    project.descHtml = html;
    project.desc = htmlToText(html);
    onChange();
  }

  function sync() {
    if (!instance || destroyed || !ready) return;
    try {
      if (!interacted) {
        lastHtml = cleanHtml(instance.value);
        return;
      }
      store(instance.value);
    } catch (error) {
      onError(error.message || String(error));
    }
  }

  async function convertEmbeddedImages() {
    if (!instance || destroyed) return;
    const doc = new DOMParser().parseFromString(instance.value, "text/html");
    const images = [...doc.querySelectorAll('img[src^="data:"], img[src^="blob:"]')];
    if (!images.length) return;

    for (const image of images) {
      const source = image.getAttribute("src");
      if (pendingEmbedded.has(source) || failedEmbedded.has(source)) continue;
      pendingEmbedded.add(source);
      onUploadState(1);
      try {
        const response = await fetch(source);
        const blob = await response.blob();
        const extension = (blob.type.split("/")[1] || "png").replace("jpeg", "jpg").replace("svg+xml", "svg");
        const file = new File([blob], `imagen-pegada.${extension}`, { type: blob.type });
        const url = await upload(file);
        const active = activeEditors.get(project);
        active?.sync();
        const currentHtml = active ? project.descHtml ?? active.get() : project.descHtml ?? lastHtml;
        const current = new DOMParser().parseFromString(currentHtml, "text/html");
        current.querySelectorAll("img").forEach((img) => {
          if (img.getAttribute("src") === source) img.setAttribute("src", url);
        });
        const next = current.body.innerHTML;
        if (active) active.set(next);
        else store(next);
      } catch (error) {
        failedEmbedded.add(source);
        onError(error.message || "No se pudo subir la imagen pegada.");
      } finally {
        pendingEmbedded.delete(source);
        onUploadState(-1);
      }
    }
  }

  const pendingEmbedded = new Set();
  const failedEmbedded = new Set();

  function updated() {
    if (!ready || destroyed) return;
    sync();
    if (/<img\b[^>]*\bsrc=["'](?:data:|blob:)/i.test(lastHtml)) {
      convertEmbeddedImages();
    }
  }

  instance = Jodit.make(textarea, {
    language: "es",
    theme: "dark",
    width: "100%",
    minHeight: 240,
    imageDefaultWidth: 640,
    maxHeight: 600,
    toolbarSticky: false,
    toolbarAdaptive: true,
    buttons,
    buttonsMD: buttons,
    buttonsSM: buttons,
    buttonsXS: ["bold", "italic", "ul", "ol", "link", "image", "undo", "redo", "dots"],
    showXPathInStatusbar: false,
    showCharsCounter: false,
    showWordsCounter: false,
    saveHeightInStorage: false,
    saveModeInStorage: false,
    askBeforePasteHTML: false,
    askBeforePasteFromWord: false,
    defaultActionOnPaste: "insert_clear_html",
    disablePlugins: ["video", "iframe", "file"],
    placeholder: "Escribe la descripción del proyecto e inserta imágenes...",
    uploader: {
      url: "/__admin/upload-image",
      insertImageAsBase64URI: false,
      imagesExtensions: ["jpg", "jpeg", "png", "gif", "webp", "avif", "svg"],
      customUploadFunction: async (data, showProgress) => {
        const files = data instanceof FormData
          ? [...data.values()].filter((value) => value instanceof File)
          : [];
        const urls = [];
        const errors = [];
        onUploadState(1);
        try {
          for (const file of files) {
            try {
              if (file.size > 10 * 1024 * 1024) {
                throw new Error("La imagen debe pesar como máximo 10 MB.");
              }
              urls.push(await upload(file));
            } catch (error) {
              errors.push(error.message || "No se pudo subir la imagen.");
            }
          }
        } finally {
          showProgress(100);
          // Jodit inserta las imágenes después de recibir la respuesta.
          setTimeout(() => {
            if (destroyed) {
              if (urls.length) {
                const active = activeEditors.get(project);
                active?.sync();
                const current = project.descHtml ?? plainToHtml(project.desc);
                const added = urls.map((url) => `<p><img src="${escapeHtml(url)}" alt=""></p>`).join("");
                if (active) active.set(current + added);
                else store(current + added);
              }
            } else {
              updated();
            }
            onUploadState(-1);
          }, 0);
        }
        if (errors.length) onError(errors.join(" "));
        return {
          success: urls.length > 0,
          time: new Date().toISOString(),
          data: {
            files: urls,
            isImages: urls.map(() => true),
            baseurl: "",
            messages: errors,
          },
        };
      },
      getMessage: (response) => response?.data?.messages?.join(" ") || "No se pudo subir la imagen.",
    },
    events: {
      afterInit: () => {
        if (instance) lastHtml = cleanHtml(instance.value);
        ready = true;
      },
      change: () => updated(),
      blur: () => updated(),
    },
  });

  const container = instance.container;
  const editable = instance.editor;
  editable?.setAttribute("role", "textbox");
  editable?.setAttribute("aria-multiline", "true");
  editable?.setAttribute("aria-label", "Descripción");

  container.addEventListener("paste", async (event) => {
    if (!editable?.contains(event.target)) return;
    const clipboard = event.clipboardData;
    if (!clipboard) return;
    let files = [...clipboard.files];
    if (!files.length) {
      files = [...clipboard.items]
        .filter((item) => item.kind === "file")
        .map((item) => item.getAsFile())
        .filter(Boolean);
    }
    if (!files.length || !files.every((file) => file.type.startsWith("image/"))) return;
    if (clipboard.getData("text/plain").trim()) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    const selection = window.getSelection();
    const range = selection?.rangeCount && editable.contains(selection.getRangeAt(0).commonAncestorContainer)
      ? selection.getRangeAt(0).cloneRange()
      : null;

    onUploadState(1);
    try {
      for (const file of files) {
        if (file.size > 10 * 1024 * 1024) {
          throw new Error("La imagen debe pesar como máximo 10 MB.");
        }
        const url = await upload(file);
        if (!destroyed && instance) {
          const image = document.createElement("img");
          image.src = url;
          image.setAttribute("src", url);
          image.alt = "";
          image.width = 640;
          if (range && editable.contains(range.commonAncestorContainer)) {
            range.deleteContents();
            range.insertNode(image);
            range.setStartAfter(image);
            range.collapse(true);
          } else {
            const paragraph = document.createElement("p");
            paragraph.append(image);
            editable.append(paragraph);
          }
          instance.synchronizeValues?.();
          updated();
        } else {
          const active = activeEditors.get(project);
          active?.sync();
          const current = project.descHtml ?? plainToHtml(project.desc);
          const next = current + `<p><img src="${escapeHtml(url)}" alt="" width="640"></p>`;
          if (active) active.set(next);
          else store(next);
        }
      }
    } catch (error) {
      onError(error.message || "No se pudo subir la imagen pegada.");
    } finally {
      onUploadState(-1);
    }
  }, true);

  const markInteraction = (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (
      container.contains(target) ||
      target.closest(".jodit-popup, .jodit-dialog")
    ) {
      interacted = true;
    }
  };
  const interactionEvents = ["pointerdown", "mousedown", "keydown", "beforeinput", "input", "paste", "drop", "click", "change"];
  for (const name of interactionEvents) {
    document.addEventListener(name, markInteraction, true);
  }

  const scheduleSync = () => setTimeout(updated, 0);
  container.addEventListener("input", scheduleSync);
  container.addEventListener("paste", scheduleSync);
  container.addEventListener("drop", scheduleSync);
  const observer = new MutationObserver(scheduleSync);
  if (editable) {
    observer.observe(editable, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
    });
  }

  // La inicialización de Jodit puede ser asíncrona.
  Promise.resolve(instance.waitForReady?.()).then(() => {
    if (!destroyed && !ready) {
      lastHtml = cleanHtml(instance.value);
      ready = true;
    }
  });

  const controller = {
    sync: updated,
    get: () => cleanHtml(instance ? instance.value : project.descHtml ?? lastHtml),
    set(html) {
      if (instance && !destroyed) {
        instance.value = html;
        store(instance.value);
      } else {
        store(html);
      }
    },
    destroy() {
      if (destroyed) return;
      sync();
      destroyed = true;
      for (const name of interactionEvents) {
        document.removeEventListener(name, markInteraction, true);
      }
      if (activeEditors.get(project) === controller) activeEditors.delete(project);
      observer.disconnect();
      instance.destruct();
      instance = null;
    },
  };
  activeEditors.set(project, controller);
  return controller;
}
