import type { Project, ProjectTemplate, ProjectTheme } from "../data/projects";

export const SITE_URL = "https://jonadavrivera.com";

export interface TemplateMeta {
  id: ProjectTemplate;
  name: string;
  badge: string;
  description: string;
  highlights: string[];
}

export const PROJECT_TEMPLATES: TemplateMeta[] = [
  {
    id: "editorial",
    name: "Editorial Case Study",
    badge: "Narrativa",
    description:
      "Diseño editorial B&W con encabezados amplios, etiquetas HTML de arquitectura, resumen ejecutivo y línea de tiempo vertical del trabajo.",
    highlights: ["Hero editorial con reglas HTML", "Timeline vertical animado", "Enfoque en historia y proceso"],
  },
  {
    id: "showcase",
    name: "Product Showcase",
    badge: "Producto",
    description:
      "Escenario central estilo lanzamiento con anillos orbitales, métricas en retícula, fases en tarjetas y galería interactiva.",
    highlights: ["Escenario centrado + anillos", "Tarjetas de impacto y KPIs", "Ideal para apps y lanzamientos"],
  },
  {
    id: "blueprint",
    name: "Technical Blueprint",
    badge: "Ingeniería",
    description:
      "Estética de plano técnico con cuadrícula marcada, barra de terminal, tabla de especificaciones y log de hitos de ingeniería.",
    highlights: ["Retícula técnica + terminal", "Log de hitos y entregables", "Ideal para plataformas y sistemas"],
  },
  {
    id: "immersive",
    name: "Immersive Story",
    badge: "Visual",
    description:
      "Portada atmosférica a pantalla completa con resplandor monocromático, trayectoria con encabezado fijo y galería visual protagonista.",
    highlights: ["Hero full-screen monocromático", "Recorrido scrollytelling", "Galería visual protagonista"],
  },
];

export interface ThemePreset {
  id: string;
  name: string;
  theme: ProjectTheme;
}

export const PROJECT_THEME_PRESETS: ThemePreset[] = [
  {
    id: "portfolio-bw",
    name: "Negro & Blanco (Portafolio)",
    theme: {
      bg: "#020204",
      surface: "#090a0f",
      accent: "#ffffff",
      accentSecondary: "#d4d4d8",
      text: "#f4f4f5",
      muted: "#a1a1aa",
    },
  },
  {
    id: "graphite-mono",
    name: "Grafito Técnico",
    theme: {
      bg: "#07080b",
      surface: "#101218",
      accent: "#f4f4f5",
      accentSecondary: "#a1a1aa",
      text: "#fafafa",
      muted: "#9ca3af",
    },
  },
  {
    id: "obsidian-contrast",
    name: "Obsidian Alto Contraste",
    theme: {
      bg: "#000000",
      surface: "#0a0a0d",
      accent: "#ffffff",
      accentSecondary: "#e4e4e7",
      text: "#ffffff",
      muted: "#a1a1aa",
    },
  },
  {
    id: "technical-paper",
    name: "Papel Blanco & Negro",
    theme: {
      bg: "#f6f6f7",
      surface: "#ffffff",
      accent: "#09090b",
      accentSecondary: "#3f3f46",
      text: "#09090b",
      muted: "#52525b",
    },
  },
  {
    id: "obsidian-cobalt",
    name: "Acento Azul (Opcional)",
    theme: {
      bg: "#05070d",
      surface: "#0d121f",
      accent: "#38bdf8",
      accentSecondary: "#e4e4e7",
      text: "#f4f4f5",
      muted: "#a1a1aa",
    },
  },
  {
    id: "eco-emerald",
    name: "Acento Esmeralda (Opcional)",
    theme: {
      bg: "#040a08",
      surface: "#0b1612",
      accent: "#34d399",
      accentSecondary: "#e4e4e7",
      text: "#f4f4f5",
      muted: "#9ca3af",
    },
  },
];

export const DEFAULT_PROJECT_THEME: ProjectTheme = {
  bg: "#020204",
  surface: "#090a0f",
  accent: "#ffffff",
  accentSecondary: "#d4d4d8",
  text: "#f4f4f5",
  muted: "#a1a1aa",
};

export function getProjectSlug(project: Pick<Project, "id" | "route">): string {
  const raw = (project.route || project.id || "")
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

export function getProjectHref(project: Pick<Project, "id" | "route">): string {
  return `/proyectos/${getProjectSlug(project)}`;
}

export function getProjectPriority(project: Pick<Project, "priority">): number {
  return typeof project.priority === "number" && Number.isFinite(project.priority)
    ? project.priority
    : 0;
}

export function sortProjectsByPriority<T extends Pick<Project, "priority">>(
  items: readonly T[],
): T[] {
  return [...items].sort((a, b) => getProjectPriority(b) - getProjectPriority(a));
}

export function getFeaturedProjects(items: readonly Project[]): Project[] {
  return sortProjectsByPriority(items.filter((project) => project.featured !== false));
}

export function getRemainingProjects(items: readonly Project[]): Project[] {
  return sortProjectsByPriority(items.filter((project) => project.featured === false));
}

/** Orden del catálogo (/proyectos): primero destacados por prioridad, luego los demás por prioridad. */
export function getCatalogOrderedProjects(items: readonly Project[]): Project[] {
  return [...getFeaturedProjects(items), ...getRemainingProjects(items)];
}

/** Orden de "Todos los proyectos" en Home: primero los no destacados por prioridad y hasta abajo los principales. */
export function getHomeAllProjects(items: readonly Project[]): Project[] {
  return [...getRemainingProjects(items), ...getFeaturedProjects(items)];
}

export function getProjectTemplate(project: Pick<Project, "template">): ProjectTemplate {
  const valid: ProjectTemplate[] = ["editorial", "showcase", "blueprint", "immersive"];
  return project.template && valid.includes(project.template) ? project.template : "editorial";
}

export function resolveProjectTheme(project: Pick<Project, "theme">): ProjectTheme {
  return {
    bg: project.theme?.bg || DEFAULT_PROJECT_THEME.bg,
    surface: project.theme?.surface || DEFAULT_PROJECT_THEME.surface,
    accent: project.theme?.accent || DEFAULT_PROJECT_THEME.accent,
    accentSecondary: project.theme?.accentSecondary || DEFAULT_PROJECT_THEME.accentSecondary,
    text: project.theme?.text || DEFAULT_PROJECT_THEME.text,
    muted: project.theme?.muted || DEFAULT_PROJECT_THEME.muted,
  };
}

function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (/^[0-9a-f]{6}$/i.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return null;
}

export function getRelativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0.05;
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function isLightColor(hex: string): boolean {
  return getRelativeLuminance(hex) > 0.38;
}

export function getContrastingHex(hex: string): "#09090b" | "#ffffff" {
  return getRelativeLuminance(hex) > 0.22 ? "#09090b" : "#ffffff";
}
