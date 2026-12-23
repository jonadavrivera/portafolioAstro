# Estructura del proyecto — Portafolio v2

Maqueta estática con la secuencia **CORE Hero** del prototipo original, separada en HTML / CSS / JS. Sin npm ni Astro.

## Árbol de archivos

```
portafoliov2/
├── index.html                 ← estructura + CDNs (Tailwind, Three, GSAP, Lenis)
├── AGENTS.md
├── PROJECT_STRUCTURE.md
├── css/
│   ├── main.css               ← @import de capas
│   ├── variables.css
│   ├── reset.css
│   ├── typography.css
│   ├── layout.css
│   ├── components.css
│   ├── sections.css           ← mac-window, flash, tema B/N, sesión
│   └── responsive.css         ← sesión en tablet / mobile
├── js/
│   ├── main.js                ← módulo ES (hooks ligeros)
│   ├── core-hero.js           ← motor Three + GSAP + Lenis (script clásico)
│   ├── about-builder.js       ← construcción Sobre mí + chrome del navegador
│   ├── experience-pipeline.js ← historial de 3 sesiones + GSAP/Three.js
│   ├── projects-gallery.js    ← ascenso de proyectos con scroll + GSAP/Three.js
│   ├── closing-pipeline.js    ← tecnologías, proceso, formación y contacto
│   ├── certificates-orbit.js  ← JSON de certificados + carrusel 3D infinito
│   ├── navigation.js
│   ├── animations.js
│   └── interactions.js
├── assets/
│   ├── images/
│   │   └── certificados/      ← tarjetas SVG de formación
│   ├── icons/
│   └── fonts/
├── data/
│   └── certificates.json      ← listado de certificados para el carrusel
└── reference/
    └── prototype-hero.html    ← monolito original (referencia)
```

## Secciones HTML

| Comentario SECTION        | Contenido                                      |
|---------------------------|------------------------------------------------|
| INICIO / CORE SHELL       | Contenedor `#inicio` + pista de scroll         |
| HERO                      | Intro editorial (`#hero-section`)              |
| MAC WINDOW                | Shell fullscreen `#mac-window` (escala en hero) |
| ABOUT BUILDER             | Navegador único `#about-builder-stage`. Chrome en el flujo de `#mac-body` (no sticky) |
| EXPERIENCE                | Historial de 3 sesiones `#experiencia`, separado de Sobre mí por `.about-experience-break` |
| PROJECTS                  | Ascenso `#proyectos`: 3 columnas en desktop (técnica, imagen, ficha) y bloque compacto en mobile |
| TECHNOLOGIES              | Stack `#tecnologias` como instalación de módulos |
| WORK PROCESS              | Pipeline `#proceso` con etapas, servicios y enfoque |
| FORMACION                 | Formación `#formacion`: carrusel 3D infinito a ancho completo, con tarjeta central destacada |
| CONTACT                   | Contacto `#cierre`: invitación a conversar, redes y logo |
| HUD                       | Telemetría de fase + bundler log               |
| SCROLL TRACK              | `#scroll-track` (520vh)                        |

## CSS

Estilos propios del prototipo (embudo, ventana Mac, tema B/N, tabs, scrollbars) viven en las capas `css/*`. Las utilidades visuales del markup siguen dependiendo de **Tailwind CDN** (igual que el prototipo), hasta una migración gradual a CSS propio.

## JavaScript

| Archivo        | Rol |
|----------------|-----|
| `core-hero.js` | Escena WebGL, scrub GSAP/ScrollTrigger, Lenis, reinicio |
| `about-builder.js` | Construcción en vivo + scroll de `#mac-body` + URL/status |
| `experience-pipeline.js` | Tres documentos live, reveal GSAP, escena Three.js y chrome |
| `projects-gallery.js` | ScrollTrigger en `#mac-body`, selección de proyectos, filtros y escena Three.js |
| `closing-pipeline.js` | Rutas finales, formación, contacto y logo |
| `certificates-orbit.js` | Lee `data/certificates.json` y anima el carrusel 3D infinito |
| `main.js`      | Entrada `type="module"` |
| `interactions.js` | Inicializa `about-builder`, experiencia, proyectos, formación y contacto |
| `navigation.js` / `animations.js` | Placeholders desacoplados del motor CORE |

`core-hero.js` se carga como **script clásico** después de los CDNs porque usa `window.THREE`, `window.gsap` y `window.Lenis`.

## Cómo visualizar

Servidor estático (p. ej. `python3 -m http.server 8787`) y abrir `index.html`.

## Nota de fidelidad

El comportamiento y el markup visual deben coincidir con `reference/prototype-hero.html`. La separación es estructural; no se ha reescrito la lógica de animación.

## Próximos pasos posibles

1. Validar scroll completo (fase → ventana Mac → Sobre mí → historial de experiencia).
2. Migrar utilidades Tailwind críticas a CSS propio, sección a sección.
3. Extraer `#experiencia` a un componente Astro (`ExperienceSession.astro`) cuando se autorice la migración.
4. Añadir Formación, Tecnologías y Proceso como rutas posteriores del mismo navegador.
5. Extraer `#proyectos` a `ProjectsGallery.astro` cuando se autorice la migración.
