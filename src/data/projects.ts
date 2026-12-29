export interface ProjectLink {
  label: string;
  href: string;
}

export interface ProjectGalleryImage {
  src: string;
  alt: string;
  /** Descripción formal del contenido de la imagen, de lo realizado y de cómo se hizo. */
  caption?: string;
}

export type CaseStudyBlock =
  | { id: string; type: "heading"; text: string }
  | { id: string; type: "paragraph"; text: string }
  | { id: string; type: "image"; src: string; alt: string; caption?: string }
  | { id: string; type: "code"; language: string; code: string };

export interface Project {
  id: string;
  route: string;
  filter: string;
  index: string;
  period: string;
  category: string;
  level: string;
  title: string;
  shortTitle: string;
  learn: string;
  desc: string;
  /** Descripción con formato HTML. `desc` conserva su versión en texto plano. */
  descHtml?: string;
  stack: string[];
  links: ProjectLink[];
  image: string;
  imageAlt: string;
  /** Descripción formal de la imagen principal. */
  imageCaption?: string;
  /** Imágenes adicionales a la principal. Se ven al abrir el proyecto. */
  gallery?: ProjectGalleryImage[];
  meta: string;
  text: string;
  learnShort: string;
  current?: boolean;
  /** Los proyectos sin este campo se muestran como destacados. */
  featured?: boolean;
  caseStudy?: CaseStudyBlock[];
}

export const projects: Project[] = [
  {
    id: "amis",
    route: "/amis",
    filter: "movil",
    index: "01",
    period: "2019 — 2025",
    category: "Aplicación Móvil",
    level: "Primer ciclo en producción",
    title: "Convención de Aseguradores AMIS",
    shortTitle: "Convención AMIS",
    learn: "Aprendí a sostener una app viva: eventos, contenido y operación real en iOS y Android.",
    desc: "Aplicación móvil multiplataforma para la gestión de eventos, ponencias y contenido institucional de la Convención de Aseguradores AMIS.",
    stack: ["Flutter", "Laravel", "Firebase", "MySQL"],
    links: [
      {
        label: "Google Play",
        href: "https://play.google.com/store/apps/details?id=com.amis_app.amis&hl=en",
      },
      {
        label: "App Store",
        href: "https://apps.apple.com/mx/app/amis/id1099930336",
      },
    ],
    image: "/assets/images/proyectos/34convencion1.webp",
    imageAlt: "Vista previa de la Convención de Aseguradores AMIS",
    meta: "01 · Móvil · 2019 — 2025",
    text: "Eventos, ponencias y contenido institucional en iOS y Android.",
    learnShort: "App viva: operación real en iOS y Android.",
    current: true,
    gallery: [
      {
        src: "/images/proyectos/screenshot-2026-12-27-at-4-44-30-p-m.png",
        alt: "Vista previa de la Convención de Aseguradores AMIS",
        caption: "Imagen informativa",
      },
    ],
    imageCaption: "Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever since 1966, when designers at Letraset and James Mosley, the librarian at St Bride Printing Library in London, took a 1914 Cicero translation and scrambled it to make dummy text for Letraset's Body Type sheets. It has survived not only many decades, but also the leap into electronic typesetting, remaining essentially unchanged. It was popularised thanks to these sheets and more recently with desktop publishing software like Aldus PageMaker and Microsoft Word including versions of Lorem Ipsum.",
  },
  {
    id: "residuoscop",
    route: "/residuoscop",
    filter: "plataforma",
    index: "02",
    period: "2020 — 2022",
    category: "Plataforma Web",
    level: "Información pública en plataforma",
    title: "ResiduosCOP — Plataforma Ambiental COP y RAE",
    shortTitle: "ResiduosCOP",
    learn: "Aprendí a ordenar información pública: documentos, noticias y un directorio que otras personas consultan.",
    desc: "Plataforma web para la gestión y difusión de información sobre residuos COP y RAE en México, con panel administrativo, noticias, documentos y directorios.",
    stack: ["Laravel", "MySQL", "Bootstrap 4", "Sass"],
    links: [{ label: "Visitar sitio", href: "https://residuoscop.org/" }],
    image: "/assets/images/proyectos/residuospreview.webp",
    imageAlt: "Vista previa de ResiduosCOP",
    meta: "02 · Plataforma · 2020 — 2022",
    text: "Información ambiental, documentos y directorio de recicladoras.",
    learnShort: "Plataforma pública con panel, noticias y directorios.",
  },
  {
    id: "la-loma",
    route: "/la-loma",
    filter: "web",
    index: "03",
    period: "2024",
    category: "Aplicación Web",
    level: "Flujos de registro y validación",
    title: "La Loma — Registro de Concurso Promocional",
    shortTitle: "La Loma",
    learn: "Aprendí a cuidar el dato de entrada: validación, comprobantes y un panel para operar el concurso.",
    desc: "Sistema web para el registro de participantes en un concurso promocional, con validación de datos, carga de comprobantes y panel administrativo.",
    stack: ["React 19", "TypeScript", "Vite", "Slim 4"],
    links: [{ label: "Visitar sitio", href: "https://laloma85.com.mx/" }],
    image: "/assets/images/proyectos/lalomahomep1.webp",
    imageAlt: "Página principal del registro de La Loma",
    meta: "03 · Web · 2024",
    text: "Registro de concurso con validación, comprobantes y panel.",
    learnShort: "Validación, comprobantes y panel administrativo.",
  },
  {
    id: "la-uni",
    route: "/la-uni",
    filter: "web",
    index: "04",
    period: "2024 — 2025",
    category: "Sitio Web",
    level: "Producto académico en escala",
    title: "La Uni — Plataforma Académica Institucional",
    shortTitle: "La Uni",
    learn: "Aprendí a construir un sitio institucional completo: inscripción, becas, catálogo y visibilidad.",
    desc: "Sitio web institucional para una universidad enfocado en la gestión académica, formularios de inscripción, becas y optimización SEO.",
    stack: ["Laravel 12", "Livewire 3", "PHP 8.2", "Tailwind CSS"],
    links: [{ label: "Visitar sitio", href: "https://launi.mx/" }],
    image: "/assets/images/proyectos/launihome.webp",
    imageAlt: "Página de inicio de La Uni",
    meta: "04 · Web · 2024 — 2025",
    text: "Plataforma académica con inscripción, becas y catálogo de carreras.",
    learnShort: "Inscripción, becas, catálogo y SEO institucional.",
  },
];
