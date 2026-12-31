// @ts-nocheck
import fs from "node:fs/promises";
import path from "node:path";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { descriptionToText, sanitizeDescription } from "../src/utils/rich-description.mjs";

const defaultRoot = fileURLToPath(new URL("../", import.meta.url));

class AdminError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const fail = (message, status = 400) => {
  throw new AdminError(message, status);
};

const isObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

function literal(node) {
  if (!node) return fail("El archivo de datos contiene un valor no compatible.");
  switch (node.type) {
    case "StringLiteral":
    case "NumericLiteral":
    case "BooleanLiteral":
      return node.value;
    case "NullLiteral":
      return null;
    case "TemplateLiteral":
      if (node.expressions.length) break;
      return node.quasis[0].value.cooked;
    case "ArrayExpression":
      return node.elements.map(literal);
    case "ObjectExpression": {
      const result = {};
      for (const prop of node.properties) {
        if (prop.type !== "ObjectProperty" || prop.computed) {
          return fail("Los datos deben contener únicamente objetos y valores literales.");
        }
        const key = prop.key.type === "Identifier" ? prop.key.name : String(prop.key.value);
        if (["__proto__", "constructor", "prototype"].includes(key)) {
          return fail("El archivo de datos contiene una propiedad no permitida.");
        }
        result[key] = literal(prop.value);
      }
      return result;
    }
    case "UnaryExpression":
      if (node.operator === "-" && node.argument.type === "NumericLiteral") {
        return -node.argument.value;
      }
      break;
    case "TSAsExpression":
    case "TSSatisfiesExpression":
    case "TSTypeAssertion":
    case "ParenthesizedExpression":
      return literal(node.expression);
  }
  return fail(`No se puede editar automáticamente una expresión de tipo ${node.type}.`);
}

function serialize(value, depth = 0) {
  const pad = "  ".repeat(depth);
  const inner = "  ".repeat(depth + 1);
  if (Array.isArray(value)) {
    if (!value.length) return "[]";
    if (value.every((item) => item === null || typeof item !== "object")) {
      const flat = `[${value.map((item) => JSON.stringify(item)).join(", ")}]`;
      if (flat.length + inner.length <= 100) return flat;
    }
    return `[\n${value.map((item) => inner + serialize(item, depth + 1)).join(",\n")},\n${pad}]`;
  }
  if (isObject(value)) {
    const entries = Object.entries(value).filter(([, item]) => item !== undefined);
    if (!entries.length) return "{}";
    return `{\n${entries
      .map(([key, item]) => {
        const name = /^[A-Za-z_$][\w$]*$/.test(key) && key !== "__proto__"
          ? key
          : `[${JSON.stringify(key)}]`;
        return `${inner}${name}: ${serialize(item, depth + 1)}`;
      })
      .join(",\n")},\n${pad}}`;
  }
  return JSON.stringify(value);
}

function object(value, label) {
  if (!isObject(value)) fail(`${label}: se esperaba un objeto.`);
  return value;
}

function array(value, label) {
  if (!Array.isArray(value)) fail(`${label}: se esperaba una lista.`);
  return value;
}

function string(value, label, required = false) {
  if (typeof value !== "string") fail(`${label}: se esperaba texto.`);
  if (required && !value.trim()) fail(`${label}: este campo es obligatorio.`);
  return value;
}

function unique(items, key, label) {
  const seen = new Set();
  for (const item of items) {
    const value = string(item[key], `${label} · ${key}`, true);
    if (seen.has(value)) fail(`${label}: el valor "${value}" de ${key} está duplicado.`);
    seen.add(value);
  }
}

function imageUrl(value, label) {
  string(value, label);
  if (!value) return;
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) return;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") return;
  } catch {}
  fail(`${label}: usa una ruta local que empiece por / o una URL http(s).`);
}

function linkUrl(value, label) {
  string(value, label, true);
  if (
    (value.startsWith("/") && !value.startsWith("//")) ||
    value.startsWith("#")
  ) {
    if (!value.includes("\\") && !/[\u0000-\u0020]/.test(value)) return;
  }
  try {
    const url = new URL(value);
    if (["https:", "http:", "mailto:", "tel:"].includes(url.protocol)) return;
  } catch {}
  fail(`${label}: enlace no válido. Usa una URL http(s), mailto:, tel: o una ruta local.`);
}

function hexColor(value, label) {
  string(value, label, true);
  if (!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value.trim())) {
    fail(`${label}: usa un color hexadecimal válido (por ejemplo #38bdf8).`);
  }
}

function projectSlugFrom(project) {
  const raw = String(project.route || project.id || "")
    .trim()
    .replace(/^\/+/, "")
    .replace(/^proyectos\/+/i, "")
    .replace(/\/+$/, "");
  const clean = raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return clean || project.id || "proyecto";
}

function validate(data) {
  object(data, "Contenido");
  const projects = array(data.projects, "Proyectos");
  const techGroups = array(data.techGroups, "Tecnologías");
  const certificates = array(data.certificates, "Certificados");

  const projectFields = [
    "id", "route", "filter", "index", "period", "category", "level", "title",
    "shortTitle", "learn", "desc", "image", "imageAlt", "meta", "text", "learnShort",
  ];

  projects.forEach((project, i) => {
    object(project, `Proyecto ${i + 1}`);
    const label = `Proyecto "${project.title || i + 1}"`;
    for (const key of projectFields) {
      string(project[key], `${label} · ${key}`, ["id", "route", "title", "filter"].includes(key));
    }
    if (!["movil", "web", "plataforma"].includes(project.filter)) {
      fail(`${label}: el filtro debe ser Móvil, Web o Plataforma.`);
    }
    imageUrl(project.image, `${label} · imagen`);
    if (project.imageCaption !== undefined) {
      string(project.imageCaption, `${label} · descripción de la imagen principal`);
    }
    if (project.gallery !== undefined) {
      array(project.gallery, `${label} · galería`).forEach((item, index) => {
        const galleryLabel = `${label} · galería ${index + 1}`;
        object(item, galleryLabel);
        string(item.src, `${galleryLabel} · imagen`, true);
        imageUrl(item.src, `${galleryLabel} · imagen`);
        string(item.alt ?? "", `${galleryLabel} · texto alternativo`);
        if (item.alt === undefined) item.alt = "";
        if (item.caption !== undefined) {
          string(item.caption, `${galleryLabel} · descripción`);
        }
      });
    }
    if (project.descHtml !== undefined) {
      string(project.descHtml, `${label} · descripción enriquecida`);
      if (/<img\b[^>]*\bsrc\s*=\s*["']?\s*(?:data:|blob:)/i.test(project.descHtml)) {
        fail(`${label}: la descripción contiene imágenes sin subir. Insértalas con el botón de imagen del editor.`);
      }
      project.descHtml = sanitizeDescription(project.descHtml);
      project.desc = descriptionToText(project.descHtml);
    }
    array(project.stack, `${label} · tecnologías`).forEach((item) =>
      string(item, `${label} · tecnología`, true),
    );
    array(project.links, `${label} · enlaces`).forEach((link) => {
      object(link, `${label} · enlace`);
      string(link.label, `${label} · etiqueta del enlace`, true);
      linkUrl(link.href, `${label} · ${link.label}`);
    });
    for (const key of ["current", "featured"]) {
      if (project[key] !== undefined && typeof project[key] !== "boolean") {
        fail(`${label} · ${key}: se esperaba un valor booleano.`);
      }
    }
    if (project.priority !== undefined) {
      if (typeof project.priority !== "number" || !Number.isFinite(project.priority)) {
        fail(`${label} · prioridad: se esperaba un número válido.`);
      }
    }
    if (project.template !== undefined) {
      string(project.template, `${label} · plantilla`, true);
      if (!["editorial", "showcase", "blueprint", "immersive"].includes(project.template)) {
        fail(`${label}: plantilla no válida. Usa editorial, showcase, blueprint o immersive.`);
      }
    }
    if (project.theme !== undefined) {
      object(project.theme, `${label} · colores`);
      for (const key of ["bg", "surface", "accent", "accentSecondary", "text", "muted"]) {
        hexColor(project.theme[key], `${label} · color ${key}`);
      }
    }
    for (const key of ["tagline", "role", "client"]) {
      if (project[key] !== undefined) string(project[key], `${label} · ${key}`);
    }
    if (project.summary !== undefined) {
      object(project.summary, `${label} · resumen`);
      for (const key of ["challenge", "solution", "impact"]) {
        if (project.summary[key] !== undefined) {
          string(project.summary[key], `${label} · resumen · ${key}`);
        }
      }
    }
    if (project.metrics !== undefined) {
      array(project.metrics, `${label} · métricas`).forEach((metric, index) => {
        const mLabel = `${label} · métrica ${index + 1}`;
        object(metric, mLabel);
        string(metric.value ?? "", `${mLabel} · valor`);
        string(metric.label ?? "", `${mLabel} · etiqueta`);
        if (metric.detail !== undefined) string(metric.detail, `${mLabel} · detalle`);
      });
    }
    if (project.journey !== undefined) {
      const steps = array(project.journey, `${label} · trayectoria`);
      steps.forEach((step, index) => {
        const sLabel = `${label} · paso ${index + 1}`;
        object(step, sLabel);
        string(step.id, `${sLabel} · id`, true);
        string(step.phase ?? "", `${sLabel} · fase`);
        string(step.title ?? "", `${sLabel} · título`);
        if (step.period !== undefined) string(step.period, `${sLabel} · periodo`);
        string(step.description ?? "", `${sLabel} · descripción`);
        if (step.deliverables !== undefined) {
          array(step.deliverables, `${sLabel} · entregables`).forEach((item) =>
            string(item, `${sLabel} · entregable`),
          );
        }
        if (step.image !== undefined) imageUrl(step.image, `${sLabel} · imagen`);
        if (step.imageAlt !== undefined) string(step.imageAlt, `${sLabel} · texto alternativo`);
      });
      unique(steps, "id", `${label} · trayectoria`);
    }
    if (project.techDetails !== undefined) {
      array(project.techDetails, `${label} · detalle de tecnologías`).forEach((item, index) => {
        const tLabel = `${label} · tecnología ${index + 1}`;
        object(item, tLabel);
        string(item.name ?? "", `${tLabel} · nombre`);
        string(item.role ?? "", `${tLabel} · rol`);
      });
    }
    if (project.seo !== undefined) {
      object(project.seo, `${label} · SEO`);
      if (project.seo.title !== undefined) string(project.seo.title, `${label} · SEO · título`);
      if (project.seo.description !== undefined) string(project.seo.description, `${label} · SEO · descripción`);
      if (project.seo.keywords !== undefined) {
        array(project.seo.keywords, `${label} · SEO · palabras clave`).forEach((kw) =>
          string(kw, `${label} · SEO · palabra clave`),
        );
      }
    }
    if (project.caseStudy !== undefined) {
      const blocks = array(project.caseStudy, `${label} · historia`);
      blocks.forEach((block, index) => {
        const blockLabel = `${label} · bloque ${index + 1}`;
        object(block, blockLabel);
        string(block.id, `${blockLabel} · id`, true);
        switch (block.type) {
          case "heading":
          case "paragraph":
            string(block.text, blockLabel);
            break;
          case "callout":
            if (block.title !== undefined) string(block.title, `${blockLabel} · título`);
            string(block.text, blockLabel);
            break;
          case "image":
            imageUrl(block.src, blockLabel);
            string(block.alt, `${blockLabel} · texto alternativo`);
            if (block.caption !== undefined) string(block.caption, `${blockLabel} · pie de foto`);
            break;
          case "code":
            string(block.language, `${blockLabel} · lenguaje`);
            string(block.code, blockLabel);
            break;
          default:
            fail(`${blockLabel}: tipo de bloque desconocido.`);
        }
      });
      unique(blocks, "id", `${label} · historia`);
    }
  });
  unique(projects, "id", "Proyectos");
  unique(projects, "route", "Proyectos");
  const seenSlugs = new Set();
  for (const project of projects) {
    const slug = projectSlugFrom(project);
    if (seenSlugs.has(slug)) {
      fail(`Proyectos: la ruta pública "/proyectos/${slug}" está duplicada.`);
    }
    seenSlugs.add(slug);
  }

  techGroups.forEach((group, i) => {
    object(group, `Grupo ${i + 1}`);
    const label = `Grupo "${group.title || i + 1}"`;
    string(group.id, `${label} · id`, true);
    string(group.title, `${label} · título`, true);
    const names = new Set();
    array(group.items, `${label} · tecnologías`).forEach((item) => {
      object(item, label);
      string(item.name, `${label} · tecnología`, true);
      if (names.has(item.name)) fail(`${label}: la tecnología "${item.name}" está duplicada.`);
      names.add(item.name);
      if (item.icon !== undefined) imageUrl(item.icon, `${label} · ${item.name}`);
      if (item.kind !== undefined && !["react", "text"].includes(item.kind)) {
        fail(`${label} · ${item.name}: tipo de icono no válido.`);
      }
    });
  });
  unique(techGroups, "id", "Tecnologías");

  certificates.forEach((cert, i) => {
    object(cert, `Certificado ${i + 1}`);
    const label = `Certificado "${cert.title || i + 1}"`;
    for (const key of ["id", "title", "issuer", "description", "image", "alt"]) {
      string(cert[key], `${label} · ${key}`, ["id", "title", "image"].includes(key));
    }
    imageUrl(cert.image, `${label} · imagen`);
  });
  unique(certificates, "id", "Certificados");
}

async function readBody(req, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) fail("La solicitud supera el tamaño permitido.", 413);
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return fail("El contenido de la solicitud no es JSON válido.");
  }
}

function checkImage(buffer, extension) {
  const ascii = (start, end) => buffer.subarray(start, end).toString("ascii");
  switch (extension) {
    case ".png":
      return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    case ".jpg":
    case ".jpeg":
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case ".gif":
      return ["GIF87a", "GIF89a"].includes(ascii(0, 6));
    case ".webp":
      return ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP";
    case ".avif":
      return ascii(4, 8) === "ftyp" && /avi[fs]/.test(ascii(8, Math.min(buffer.length, 32)));
    case ".svg": {
      const text = buffer.toString("utf8");
      return /<svg[\s>]/i.test(text);
    }
    default:
      return false;
  }
}

const loopback = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);

export function localPortfolioAdminPlugin({ root = defaultRoot } = {}) {
  const files = {
    projects: path.join(root, "src/data/projects.ts"),
    techGroups: path.join(root, "src/data/technologies.ts"),
    certificates: path.join(root, "public/data/certificates.json"),
  };
  const folders = new Map([
    ["proyectos", "public/images/proyectos"],
    ["iconos", "public/images/iconos"],
    ["certificados", "public/assets/images/certificados"],
  ]);
  const token = randomBytes(24).toString("hex");
  let queue = Promise.resolve();

  async function parseData(source, name) {
    const requireAstro = createRequire(path.join(defaultRoot, "node_modules/astro/package.json"));
    const magicast = await import(pathToFileURL(requireAstro.resolve("magicast")).href);
    const ast = magicast.parseModule(source).$ast;
    for (const node of (ast.program || ast).body) {
      const declaration = node.type === "ExportNamedDeclaration" ? node.declaration : null;
      if (declaration?.type !== "VariableDeclaration") continue;
      for (const item of declaration.declarations) {
        if (item.id.type === "Identifier" && item.id.name === name) {
          return {
            value: literal(item.init),
            start: item.init.start,
            end: item.init.end,
            elements: item.init.elements || [],
          };
        }
      }
    }
    return fail(`No se encontró la exportación ${name}.`, 500);
  }

  async function readState() {
    const [projectsRaw, techRaw, certsRaw] = await Promise.all([
      fs.readFile(files.projects, "utf8"),
      fs.readFile(files.techGroups, "utf8"),
      fs.readFile(files.certificates, "utf8"),
    ]);
    const projects = await parseData(projectsRaw, "projects");
    const techGroups = await parseData(techRaw, "techGroups");
    const certs = JSON.parse(certsRaw);
    const revision = createHash("sha256")
      .update(JSON.stringify([projectsRaw, techRaw, certsRaw]))
      .digest("hex");
    return {
      raw: { projects: projectsRaw, techGroups: techRaw, certificates: certsRaw },
      parsed: { projects, techGroups },
      certs,
      revision,
      data: {
        projects: projects.value,
        techGroups: techGroups.value,
        certificates: certs.certificates,
      },
    };
  }

  function authorize(req) {
    if (!loopback.has(req.socket.remoteAddress)) {
      fail("El administrador solo está disponible desde este equipo.", 403);
    }
    let host;
    try {
      host = new URL(`http://${req.headers.host}`);
    } catch {
      fail("Host no permitido.", 403);
    }
    if (!["localhost", "127.0.0.1", "[::1]"].includes(host.hostname)) {
      fail("Host no permitido.", 403);
    }
    const origin = req.headers.origin;
    if (origin) {
      let parsed;
      try {
        parsed = new URL(origin);
      } catch {
        fail("Origen no permitido.", 403);
      }
      if (parsed.host !== host.host || !["http:", "https:"].includes(parsed.protocol)) {
        fail("Origen no permitido.", 403);
      }
    }
    const site = req.headers["sec-fetch-site"];
    if (site && site !== "same-origin" && site !== "none") {
      fail("Origen no permitido.", 403);
    }
    if (req.headers["x-portfolio-admin"] !== "1") {
      fail("Solicitud no autorizada.", 403);
    }
  }

  async function save(body, server) {
    validate(body);
    const current = await readState();
    if (body.revision !== current.revision) {
      fail(
        "Los archivos cambiaron en disco desde que abriste el administrador. Descarta los cambios o copia tu contenido y recarga para obtener la versión actual.",
        409,
      );
    }

    const getPriority = (project) =>
      typeof project.priority === "number" && Number.isFinite(project.priority)
        ? project.priority
        : 0;
    const byPriorityDesc = (a, b) => getPriority(b) - getPriority(a);
    const projects = [
      ...body.projects.filter((project) => project.featured !== false).sort(byPriorityDesc),
      ...body.projects.filter((project) => project.featured === false).sort(byPriorityDesc),
    ];
    const next = {
      projects,
      techGroups: body.techGroups,
      certificates: body.certificates,
    };
    const writes = [];

    for (const key of ["projects", "techGroups", "certificates"]) {
      if (JSON.stringify(next[key]) === JSON.stringify(current.data[key])) continue;
      let content;
      if (key === "certificates") {
        content = JSON.stringify({ ...current.certs, certificates: next.certificates }, null, 2) + "\n";
      } else {
        const source = current.raw[key];
        const parsed = current.parsed[key];
        const originalItems = parsed.value.map((value, index) => ({
          json: JSON.stringify(value),
          text: source.slice(parsed.elements[index].start, parsed.elements[index].end),
        }));
        const items = next[key].map((value) => {
          const json = JSON.stringify(value);
          const index = originalItems.findIndex((item) => item.json === json);
          if (index >= 0) return originalItems.splice(index, 1)[0].text;
          return serialize(value, 1);
        });
        const serialized = items.length ? `[\n${items.map((item) => "  " + item).join(",\n")},\n]` : "[]";
        content = source.slice(0, parsed.start) + serialized + source.slice(parsed.end);
      }
      writes.push({ key, file: files[key], content, previous: current.raw[key] });
    }

    const committed = [];
    try {
      for (const write of writes) {
        const temp = `${write.file}.${randomUUID()}.tmp`;
        try {
          const stat = await fs.stat(write.file);
          await fs.writeFile(temp, write.content, { encoding: "utf8", mode: stat.mode });
          await fs.rename(temp, write.file);
        } finally {
          await fs.rm(temp, { force: true });
        }
        committed.push(write);
      }
    } catch (error) {
      for (const write of committed.reverse()) {
        await fs.writeFile(write.file, write.previous, "utf8");
      }
      throw error;
    }

    // Los archivos públicos no siempre forman parte del grafo de módulos.
    if (writes.some((write) => write.key === "certificates")) {
      server.ws.send({
        type: "full-reload",
        triggeredBy: files.certificates,
      });
    }

    const saved = await readState();
    return { ok: true, ...saved.data, revision: saved.revision };
  }

  async function upload(body) {
    object(body, "Imagen");
    const folder = folders.get(body.folder);
    if (!folder) fail("Carpeta no permitida.");
    const filename = string(body.filename, "Nombre del archivo", true);
    const extension = path.extname(filename).toLowerCase();
    if (![".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif", ".svg"].includes(extension)) {
      fail("Formato no permitido. Usa PNG, JPG, WebP, GIF, AVIF o SVG.");
    }
    const base64 = string(body.base64, "Imagen", true);
    if (
      base64.length % 4 !== 0 ||
      !/^[A-Za-z0-9+/]*={0,2}$/.test(base64)
    ) {
      fail("La imagen codificada no es válida.");
    }
    const buffer = Buffer.from(base64, "base64");
    if (!buffer.length || buffer.length > 10 * 1024 * 1024) {
      fail("La imagen debe pesar como máximo 10 MB.", 413);
    }
    if (!checkImage(buffer, extension)) {
      fail("El contenido del archivo no corresponde al formato de imagen indicado.");
    }

    const base = path
      .basename(filename, path.extname(filename))
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "imagen";

    const directory = path.resolve(root, folder);
    await fs.mkdir(directory, { recursive: true });
    const publicRoot = await fs.realpath(path.join(root, "public"));
    const realDirectory = await fs.realpath(directory);
    if (!realDirectory.startsWith(publicRoot + path.sep)) {
      fail("La carpeta de destino no está permitida.");
    }

    for (let attempt = 0; attempt < 1000; attempt++) {
      const name = `${base}${attempt ? `-${attempt + 1}` : ""}${extension}`;
      const destination = path.join(realDirectory, name);
      try {
        await fs.writeFile(destination, buffer, { flag: "wx" });
        return {
          ok: true,
          url: "/" + path.posix.join(folder.slice("public/".length), name),
        };
      } catch (error) {
        if (error.code !== "EEXIST") throw error;
      }
    }
    return fail("No se pudo generar un nombre disponible para la imagen.");
  }

  return {
    name: "local-portfolio-admin",
    apply: /** @type {"serve"} */ ("serve"),
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathname = (req.url || "").split("?")[0];

        // Sirve las imágenes recién subidas aunque el servidor aún no detecte la carpeta.
        const uploaded = pathname.match(/^\/(images\/proyectos|images\/iconos|assets\/images\/certificados)\/([^/]+)$/);
        if (uploaded && (req.method === "GET" || req.method === "HEAD")) {
          try {
            const name = decodeURIComponent(uploaded[2]);
            const types = {
              ".png": "image/png",
              ".jpg": "image/jpeg",
              ".jpeg": "image/jpeg",
              ".webp": "image/webp",
              ".gif": "image/gif",
              ".avif": "image/avif",
              ".svg": "image/svg+xml",
            };
            const type = types[path.extname(name).toLowerCase()];
            if (type && name !== "." && name !== ".." && !/[\\/\0]/.test(name)) {
              const publicRoot = await fs.realpath(path.join(root, "public"));
              const file = await fs.realpath(path.join(publicRoot, uploaded[1], name));
              if (file.startsWith(publicRoot + path.sep) && (await fs.stat(file)).isFile()) {
                const content = await fs.readFile(file);
                res.statusCode = 200;
                res.setHeader("Content-Type", type);
                res.setHeader("Content-Length", content.length);
                res.setHeader("Cache-Control", "no-cache");
                res.setHeader("X-Content-Type-Options", "nosniff");
                if (type === "image/svg+xml") {
                  res.setHeader("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; sandbox");
                }
                res.end(req.method === "HEAD" ? undefined : content);
                return;
              }
            }
          } catch {
            // Deja que Astro gestione los archivos que no se pudieron leer.
          }
          return next();
        }

        if (!pathname.startsWith("/__admin/") && pathname !== "/__admin") return next();

        const send = (status, payload) => {
          res.statusCode = status;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.setHeader("Cache-Control", "no-store");
          res.setHeader("X-Content-Type-Options", "nosniff");
          res.end(JSON.stringify(payload));
        };

        try {
          authorize(req);
          if (pathname === "/__admin/state") {
            if (req.method !== "GET") fail("Método no permitido.", 405);
            await queue;
            const current = await readState();
            return send(200, { ...current.data, revision: current.revision, token });
          }

          if (pathname !== "/__admin/save-all" && pathname !== "/__admin/upload-image") {
            fail("Ruta no encontrada.", 404);
          }
          if (req.method !== "POST") fail("Método no permitido.", 405);
          if (req.headers["x-portfolio-token"] !== token) {
            fail("La sesión del administrador expiró. Tus cambios siguen como borrador; recarga la página.", 403);
          }
          if (!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"] || "")) {
            fail("Se requiere contenido JSON.", 415);
          }

          const body = await readBody(
            req,
            pathname === "/__admin/upload-image" ? 15 * 1024 * 1024 : 5 * 1024 * 1024,
          );
          const operation = queue.then(() =>
            pathname === "/__admin/save-all" ? save(body, server) : upload(body),
          );
          queue = operation.catch(() => {});
          return send(200, await operation);
        } catch (error) {
          if (!res.headersSent) {
            send(error.status || 500, { error: error.message || String(error) });
          } else {
            res.end();
          }
        }
      });
    },
  };
}
