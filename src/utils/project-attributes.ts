import type { Project } from "../data/projects";

export function projectAttributes(project: Project) {
  return {
    "data-project": project.id,
    "data-route": project.route,
    "data-filter": project.filter,
    "data-index": project.index,
    "data-period": project.period,
    "data-category": project.category,
    "data-level": project.level,
    "data-title": project.title,
    "data-short-title": project.shortTitle,
    "data-learn": project.learn,
    "data-desc": project.desc,
    "data-text": project.text,
    "data-image": project.image,
    "data-alt": project.imageAlt,
    "data-caption": project.imageCaption || "",
    "data-gallery-json": JSON.stringify(
      (project.gallery ?? []).filter((item) => item.src).map((item) => ({
        src: item.src,
        alt: item.alt || "",
        caption: item.caption || "",
      })),
    ),
    "data-stack": project.stack.join("|"),
    "data-links": project.links.map((link) => `${link.label}|${link.href}`).join(";"),
    "data-stack-json": JSON.stringify(project.stack),
    "data-links-json": JSON.stringify(project.links),
  };
}
