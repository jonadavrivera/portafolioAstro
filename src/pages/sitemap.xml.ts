import type { APIRoute } from "astro";
import { projects } from "../data/projects";
import { SITE_URL, getCatalogOrderedProjects, getProjectHref } from "../utils/project-routing";

export const GET: APIRoute = ({ site }) => {
  const base = (site?.toString() || SITE_URL).replace(/\/$/, "");
  const ordered = getCatalogOrderedProjects(projects);
  const urls = [
    `${base}/`,
    `${base}/proyectos`,
    ...ordered.map((project) => `${base}${getProjectHref(project)}`),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (url, index) => `  <url>
    <loc>${url}</loc>
    <priority>${index === 0 ? "1.0" : index === 1 ? "0.9" : "0.85"}</priority>
  </url>`,
  )
  .join("\n")}
</urlset>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
    },
  });
};
