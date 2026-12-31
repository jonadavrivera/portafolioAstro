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

export type ProjectTemplate = "editorial" | "showcase" | "blueprint" | "immersive";

export interface ProjectTheme {
  bg: string;
  surface: string;
  accent: string;
  accentSecondary: string;
  text: string;
  muted: string;
}

export interface ProjectSummary {
  challenge?: string;
  solution?: string;
  impact?: string;
}

export interface ProjectMetric {
  value: string;
  label: string;
  detail?: string;
}

export interface ProjectJourneyStep {
  id: string;
  phase: string;
  title: string;
  period?: string;
  description: string;
  deliverables?: string[];
  image?: string;
  imageAlt?: string;
}

export interface ProjectTechDetail {
  name: string;
  role: string;
}

export interface ProjectSeo {
  title?: string;
  description?: string;
  keywords?: string[];
}

export type CaseStudyBlock =
  | { id: string; type: "heading"; text: string }
  | { id: string; type: "paragraph"; text: string }
  | { id: string; type: "image"; src: string; alt: string; caption?: string }
  | { id: string; type: "code"; language: string; code: string }
  | { id: string; type: "callout"; title?: string; text: string };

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
  /** Prioridad de ordenamiento: entre mayor sea el número, más arriba se muestra. */
  priority?: number;
  /** Plantilla visual para la landing page dedicada del proyecto. */
  template?: ProjectTemplate;
  /** Paleta de colores personalizada del proyecto. */
  theme?: ProjectTheme;
  /** Subtítulo / propuesta de valor para el hero del proyecto. */
  tagline?: string;
  /** Rol desempeñado durante el proyecto. */
  role?: string;
  /** Cliente, empresa o institución. */
  client?: string;
  /** Resumen estructurado: reto, solución e impacto. */
  summary?: ProjectSummary;
  /** Métricas o logros cuantificables / destacables. */
  metrics?: ProjectMetric[];
  /** Camino del trabajo / trayectoria paso a paso. */
  journey?: ProjectJourneyStep[];
  /** Detalle de cómo se aplicó cada tecnología en el proyecto. */
  techDetails?: ProjectTechDetail[];
  /** Configuración SEO dedicada para la ruta /proyectos/[slug]. */
  seo?: ProjectSeo;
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
        caption: "Interfaz operativa de agenda y contenido institucional diseñada para consulta rápida durante la convención.",
      },
    ],
    imageCaption: "Pantalla principal de la aplicación móvil de la Convención de Aseguradores AMIS, integrando programa, ponentes y avisos en tiempo real.",
    template: "showcase",
    theme: {
      bg: "#020204",
      surface: "#090a0f",
      accent: "#ffffff",
      accentSecondary: "#d4d4d8",
      text: "#f4f4f5",
      muted: "#a1a1aa",
    },
    tagline: "Experiencia móvil multiplataforma diseñada para sostener ediciones consecutivas de la convención aseguradora más relevante del país.",
    role: "Desarrollo Mobile & Backend Full Stack",
    client: "Asociación Mexicana de Instituciones de Seguros (AMIS)",
    summary: {
      challenge: "Mantener una aplicación estable en iOS y Android durante eventos de alta concurrencia, actualizando agenda, ponentes y notificaciones en tiempo real sin interrumpir la operación.",
      solution: "Arquitectura desacoplada con Flutter en cliente, API robusta en Laravel con MySQL y distribución instantánea de alertas mediante Firebase Cloud Messaging.",
      impact: "Operación continua durante múltiples ediciones anuales con publicación verificada en Google Play y App Store.",
    },
    metrics: [
      { value: "2019–2025", label: "Ciclo continuo", detail: "Evolución y soporte en múltiples ediciones" },
      { value: "iOS & Android", label: "Base unificada", detail: "Compilación nativa con Flutter" },
      { value: "Tiempo real", label: "Notificaciones", detail: "Avisos de sala y cambios de agenda" },
    ],
    journey: [
      {
        id: "amis-step-1",
        phase: "01 · Descubrimiento",
        title: "Levantamiento operativo del evento",
        period: "Fase inicial",
        description: "Mapeo de los flujos críticos de asistentes, ponentes y equipo organizador: consultas offline de agenda, biografías, sedes y actualizaciones de último minuto.",
        deliverables: ["Mapa de navegación móvil", "Modelo de entidades del evento", "Flujo de publicación de contenidos"],
      },
      {
        id: "amis-step-2",
        phase: "02 · Arquitectura",
        title: "Backend administrable y API de sincronización",
        period: "Construcción base",
        description: "Diseño de servicios REST en Laravel conectados a MySQL para administrar ediciones, horarios y notificaciones push desde un panel centralizado.",
        deliverables: ["API REST en Laravel", "Esquema relacional MySQL", "Integración con Firebase"],
      },
      {
        id: "amis-step-3",
        phase: "03 · Producto Móvil",
        title: "Interfaz multiplataforma y publicación en tiendas",
        period: "Despliegue y evolución",
        description: "Implementación en Flutter priorizando velocidad de lectura, caché de información clave y cumplimiento continuo con políticas de App Store y Google Play.",
        deliverables: ["App iOS y Android", "Alertas push segmentadas", "Mantenimiento anual en producción"],
      },
    ],
    techDetails: [
      { name: "Flutter", role: "Interfaz nativa multiplataforma con una sola base de código para iOS y Android." },
      { name: "Laravel", role: "Panel de administración y API REST para gestionar ediciones, agenda y ponentes." },
      { name: "Firebase", role: "Notificaciones push en vivo y analítica operativa durante el evento." },
      { name: "MySQL", role: "Persistencia estructurada para programas, salas, patrocinadores y usuarios." },
    ],
    seo: {
      title: "Convención AMIS — App Móvil en Flutter y Laravel | Jonathan Rivera",
      description: "Caso de estudio del desarrollo de la aplicación móvil multiplataforma para la Convención de Aseguradores AMIS en Flutter, Laravel, Firebase y MySQL.",
      keywords: ["Flutter", "Laravel", "Firebase", "App Móvil", "AMIS", "Caso de estudio"],
    },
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
    template: "blueprint",
    theme: {
      bg: "#020204",
      surface: "#090a0f",
      accent: "#ffffff",
      accentSecondary: "#d4d4d8",
      text: "#f4f4f5",
      muted: "#a1a1aa",
    },
    tagline: "Plataforma pública de consulta ambiental para organizar normativa, repositorio documental y directorio nacional de recicladoras.",
    role: "Desarrollador Full Stack",
    client: "Proyecto Nacional ResiduosCOP México",
    summary: {
      challenge: "Estructurar un volumen amplio de normativa ambiental, guías técnicas y datos de recicladoras de forma accesible para ciudadanos, investigadores e instituciones.",
      solution: "Plataforma web con CMS a la medida en Laravel y MySQL, buscadores filtrables de documentos y un directorio categorizado con gestión editorial independiente.",
      impact: "Información ambiental centralizada, actualizable sin dependencia técnica y consultable desde cualquier dispositivo.",
    },
    metrics: [
      { value: "4 módulos", label: "Ecosistema público", detail: "Noticias, biblioteca, directorio y CMS" },
      { value: "100%", label: "Autogestionable", detail: "Panel administrativo para el equipo editorial" },
      { value: "2020–2022", label: "Operación activa", detail: "Difusión continua de información COP y RAE" },
    ],
    journey: [
      {
        id: "residuos-step-1",
        phase: "01 · Arquitectura de información",
        title: "Taxonomía documental y directorio",
        period: "Diseño estructural",
        description: "Clasificación de materiales técnicos, boletines y empresas recicladoras para reducir la fricción de búsqueda y facilitar consultas públicas claras.",
        deliverables: ["Mapa de taxonomía ambiental", "Estructura de base de datos", "Flujo de roles editoriales"],
      },
      {
        id: "residuos-step-2",
        phase: "02 · Desarrollo Backend",
        title: "Panel administrativo y gestor de archivos",
        period: "Implementación",
        description: "Construcción de módulos CRUD seguros en Laravel con carga de documentos descargables, control de publicación y vistas responsivas con Sass y Bootstrap 4.",
        deliverables: ["CMS en Laravel", "Repositorio de documentos", "Directorio filtrable"],
      },
      {
        id: "residuos-step-3",
        phase: "03 · Estabilización",
        title: "Optimización y entrega al equipo operativo",
        period: "Lanzamiento",
        description: "Ajustes de rendimiento en consultas SQL, capacitación al personal editor y despliegue en producción orientado a consulta ciudadana continua.",
        deliverables: ["Consultas indexadas", "Guía de operación", "Despliegue en producción"],
      },
    ],
    techDetails: [
      { name: "Laravel", role: "Motor principal de la plataforma pública, rutas SEO y panel administrativo." },
      { name: "MySQL", role: "Almacenamiento relacional de documentos, noticias, categorías y directorio." },
      { name: "Bootstrap 4", role: "Sistema responsivo consistente para consulta en escritorio y dispositivos móviles." },
      { name: "Sass", role: "Personalización modular de identidad visual, variables cromáticas y componentes." },
    ],
    seo: {
      title: "ResiduosCOP — Plataforma Web Ambiental en Laravel | Jonathan Rivera",
      description: "Arquitectura y desarrollo de ResiduosCOP, plataforma web de información ambiental, repositorio documental y directorio de recicladoras en México.",
      keywords: ["Laravel", "MySQL", "Plataforma Web", "ResiduosCOP", "Desarrollo Full Stack"],
    },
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
    template: "immersive",
    theme: {
      bg: "#020204",
      surface: "#090a0f",
      accent: "#ffffff",
      accentSecondary: "#d4d4d8",
      text: "#f4f4f5",
      muted: "#a1a1aa",
    },
    tagline: "Flujo promocional ágil pensado para convertir registros con validación estricta de comprobantes y control operativo sin fricción.",
    role: "Arquitectura Frontend & API Backend",
    client: "Campaña Promocional La Loma",
    summary: {
      challenge: "Recibir registros masivos de participantes desde dispositivos móviles evitando duplicados, tickets inválidos y cuellos de botella durante la revisión manual.",
      solution: "SPA ultrarrápida en React 19 + TypeScript + Vite conectada a una API ligera en Slim 4 con validación de campos, carga segura de comprobantes y consola de auditoría.",
      impact: "Experiencia de registro clara en pocos pasos y operación transparente para validar participaciones en tiempo récord.",
    },
    metrics: [
      { value: "SPA Rápida", label: "React 19 + Vite", detail: "Interfaz fluida optimizada para móvil" },
      { value: "Doble filtro", label: "Validación de datos", detail: "Reglas en cliente y verificación en API" },
      { value: "Panel Live", label: "Auditoría de tickets", detail: "Revisión y seguimiento de participantes" },
    ],
    journey: [
      {
        id: "laloma-step-1",
        phase: "01 · Flujo de Usuario",
        title: "Diseño del embudo de registro",
        period: "UX & Validación",
        description: "Simplificación del formulario de participación con retroalimentación inmediata, previsualización del comprobante y mensajes claros de error.",
        deliverables: ["Flujo paso a paso", "Reglas de validación TypeScript", "Carga optimizada de tickets"],
      },
      {
        id: "laloma-step-2",
        phase: "02 · API & Seguridad",
        title: "Backend ligero con Slim 4",
        period: "Integración",
        description: "Implementación de endpoints ligeros para ingesta segura de archivos, prevención de registros duplicados y exportación de datos para el equipo de campaña.",
        deliverables: ["API REST en Slim 4", "Almacenamiento seguro de comprobantes", "Panel administrativo"],
      },
    ],
    techDetails: [
      { name: "React 19", role: "Interfaz interactiva de registro y panel de gestión en tiempo real." },
      { name: "TypeScript", role: "Tipado estricto en formularios, estados de validación y contratos de API." },
      { name: "Vite", role: "Empaquetado veloz y tiempos mínimos de carga para tráfico móvil de campaña." },
      { name: "Slim 4", role: "Microframework PHP ligero para endpoints de registro, archivos y administración." },
    ],
    seo: {
      title: "La Loma — Sistema de Registro en React 19 y Slim 4 | Jonathan Rivera",
      description: "Caso de estudio del sistema web de registro promocional La Loma desarrollado con React 19, TypeScript, Vite y Slim 4.",
      keywords: ["React 19", "TypeScript", "Vite", "Slim 4", "Aplicación Web", "La Loma"],
    },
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
    template: "editorial",
    theme: {
      bg: "#020204",
      surface: "#090a0f",
      accent: "#ffffff",
      accentSecondary: "#d4d4d8",
      text: "#f4f4f5",
      muted: "#a1a1aa",
    },
    tagline: "Plataforma institucional moderna enfocada en captación estudiantil, oferta educativa interactiva y posicionamiento orgánico.",
    role: "Líder Técnico Full Stack",
    client: "La Uni — Institución Universitaria",
    summary: {
      challenge: "Unificar el catálogo de licenciaturas, procesos de becas e inscripción en un sitio rápido, fácil de administrar y competitivo en buscadores.",
      solution: "Arquitectura moderna con Laravel 12, Livewire 3, PHP 8.2 y Tailwind CSS, logrando interacciones reactivas sin sacrificar renderizado SSR y SEO técnico.",
      impact: "Catálogo académico escalable, formularios de captación confiables y bases sólidas de posicionamiento en Google.",
    },
    metrics: [
      { value: "Laravel 12", label: "Stack moderno", detail: "SSR + reactividad limpia con Livewire 3" },
      { value: "SEO Técnico", label: "Visibilidad orgánica", detail: "Semántica, metadatos y velocidad" },
      { value: "Admisiones", label: "Flujo integral", detail: "Inscripción, becas y catálogo" },
    ],
    journey: [
      {
        id: "launi-step-1",
        phase: "01 · Estrategia & SEO",
        title: "Estructura orientada a captación académica",
        period: "Planeación",
        description: "Definición de rutas limpias por programa educativo, jerarquía semántica HTML5 y puntos estratégicos de conversión para solicitudes de informes y becas.",
        deliverables: ["Arquitectura de URLs SEO", "Sistema de diseño en Tailwind", "Flujos de admisión"],
      },
      {
        id: "launi-step-2",
        phase: "02 · Ingeniería Full Stack",
        title: "Componentes reactivos con Livewire 3",
        period: "Desarrollo",
        description: "Construcción de filtros de carreras, formularios validados de becas e inscripción y panel institucional sobre Laravel 12 y PHP 8.2.",
        deliverables: ["Catálogo dinámico de carreras", "Formularios de inscripción y becas", "Gestión de contenidos"],
      },
      {
        id: "launi-step-3",
        phase: "03 · Producción",
        title: "Rendimiento y despliegue institucional",
        period: "Entrega",
        description: "Optimización de activos, caché de vistas y monitoreo de métricas Core Web Vitals para asegurar carga rápida desde campañas digitales y búsquedas orgánicas.",
        deliverables: ["Optimización LCP/CLS", "Metadatos estructurados", "Puesta en producción"],
      },
    ],
    techDetails: [
      { name: "Laravel 12", role: "Base MVC moderna, ruteo limpio, seguridad y gestión académica." },
      { name: "Livewire 3", role: "Interactividad en tiempo real en formularios y filtros manteniendo renderizado en servidor." },
      { name: "PHP 8.2", role: "Tipado moderno, rendimiento mejorado y lógica de negocio mantenible." },
      { name: "Tailwind CSS", role: "Sistema visual coherente, responsivo y optimizado para producción." },
    ],
    seo: {
      title: "La Uni — Plataforma Académica en Laravel 12 y Livewire 3 | Jonathan Rivera",
      description: "Desarrollo del sitio web institucional de La Uni con Laravel 12, Livewire 3, PHP 8.2 y Tailwind CSS enfocado en admisiones, becas y SEO.",
      keywords: ["Laravel 12", "Livewire 3", "PHP 8.2", "Tailwind CSS", "SEO", "Plataforma Académica"],
    },
  },
];
