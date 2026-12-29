import { techGroups, type TechItem } from "../data/technologies";

const EXTRA_ICONS: Record<string, TechItem> = {
  tailwind: { name: "Tailwind CSS", icon: "/assets/images/iconos/Tailwind.svg" },
  "tailwind css": { name: "Tailwind CSS", icon: "/assets/images/iconos/Tailwind.svg" },
  apache: { name: "Apache", icon: "/assets/images/iconos/Apache.svg" },
  vps: { name: "VPS", icon: "/assets/images/iconos/vpn.svg" },
  node: { name: "Node.js", icon: "/assets/images/iconos/nodejs.svg" },
  "node.js": { name: "Node.js", icon: "/assets/images/iconos/nodejs.svg" },
  postgres: { name: "PostgreSQL", icon: "/assets/images/iconos/PostgresSQL.svg" },
  postgresql: { name: "PostgreSQL", icon: "/assets/images/iconos/PostgresSQL.svg" },
  html: { name: "HTML 5", icon: "/assets/images/iconos/HTML5.svg" },
  css: { name: "CSS 3", icon: "/assets/images/iconos/CSS3.svg" },
  react: { name: "React", kind: "react" },
  vue: { name: "Vue", icon: "/assets/images/iconos/Vue.svg" },
  "vue.js": { name: "Vue", icon: "/assets/images/iconos/Vue.svg" },
  vuejs: { name: "Vue", icon: "/assets/images/iconos/Vue.svg" },
  firebase: { name: "Firebase", icon: "/assets/images/iconos/Firebase.svg" },
  gsap: { name: "GSAP", icon: "/assets/images/iconos/GSAP.svg" },
  astro: { name: "Astro", icon: "/assets/images/iconos/Astro.svg" },
  python: { name: "Python", icon: "/assets/images/iconos/Python.svg" },
  bootstrap: { name: "Bootstrap", icon: "/assets/images/iconos/Bootstrap.svg" },
  sass: { name: "Sass", icon: "/assets/images/iconos/Sass.svg" },
  scss: { name: "Sass", icon: "/assets/images/iconos/Sass.svg" },
  slim: { name: "Slim", icon: "/assets/images/iconos/Slim.svg" },
  pest: { name: "Pest", icon: "/assets/images/iconos/Pest.svg" },
};

function normalizeTechName(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/\s+v?\d+(?:\.\d+)*$/i, "");
}

const catalog = new Map<string, TechItem>();

for (const group of techGroups) {
  for (const item of group.items) {
    catalog.set(normalizeTechName(item.name), item);
    catalog.set(item.name.trim().toLowerCase(), item);
  }
}

for (const [key, item] of Object.entries(EXTRA_ICONS)) {
  catalog.set(key, item);
}

export function resolveTech(name: string): TechItem {
  const raw = name.trim();
  const exact = catalog.get(raw.toLowerCase());
  if (exact) return { ...exact, name: raw };
  const normalized = catalog.get(normalizeTechName(raw));
  if (normalized) return { ...normalized, name: raw };
  return { name: raw, kind: "text" };
}

export function techMonogram(name: string) {
  const parts = name
    .replace(/[^a-zA-Z0-9.+# ]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length > 1) {
    return parts
      .map((part) => part[0])
      .join("")
      .slice(0, 3)
      .toUpperCase();
  }
  return (parts[0] || name).slice(0, 3).toUpperCase();
}
