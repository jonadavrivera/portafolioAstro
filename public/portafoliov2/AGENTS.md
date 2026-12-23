# AGENTS.md — Reglas de desarrollo del portafolio

## 1. Objetivo del proyecto

El proyecto se desarrollará inicialmente utilizando exclusivamente:

- HTML5.
- CSS3.
- JavaScript moderno (ES6+).
- Recursos estáticos locales.

La primera etapa consiste en construir una maqueta web completamente funcional, visualmente atractiva, responsive y sin necesidad de herramientas de compilación.

Posteriormente, esta maqueta será migrada a Astro.

**Regla principal:** todo el código debe escribirse pensando en su futura conversión a componentes independientes de Astro.

No introducir frameworks, dependencias o herramientas de compilación durante la primera etapa.

## 2. Separación obligatoria del código

Nunca mezclar grandes bloques de CSS o JavaScript dentro del HTML.

### HTML
El archivo `index.html` será responsable exclusivamente de:

- Estructura semántica.
- Contenido.
- Jerarquía de secciones.
- Referencias a hojas de estilo.
- Referencias a módulos JavaScript.

No utilizar etiquetas `<style>` para escribir hojas de estilo completas.

No utilizar atributos `style=""` para definir estilos directamente en los elementos.

No utilizar atributos `onclick`, `onmouseover` u otros eventos inline.

### CSS

Todo el CSS debe permanecer dentro de archivos `.css`.

Distribuir los estilos según su responsabilidad:

- `variables.css`: colores, tipografías, tamaños, espaciados y variables globales.
- `reset.css`: normalización y estilos iniciales.
- `typography.css`: encabezados, párrafos, enlaces y jerarquía tipográfica.
- `layout.css`: contenedores, grids, flexbox y estructuras generales.
- `components.css`: botones, tarjetas, etiquetas y elementos reutilizables.
- `sections.css`: estilos particulares de cada sección.
- `responsive.css`: media queries y adaptaciones para dispositivos.

`main.css` será el punto de entrada e importará los demás archivos mediante `@import`.

No duplicar reglas CSS existentes.

Utilizar variables CSS para mantener consistencia visual.

### JavaScript

Todo el JavaScript debe permanecer dentro de archivos `.js`.

Separar las funcionalidades por responsabilidad:

- `main.js`: inicialización general.
- `navigation.js`: menú, navegación y comportamiento del header.
- `animations.js`: animaciones y efectos de entrada.
- `interactions.js`: interacciones generales.
- `cursor.js`: cursor personalizado, únicamente si el diseño lo requiere.

Utilizar módulos nativos de JavaScript mediante `type="module"`.

Evitar variables globales y funciones declaradas directamente en el HTML.

No utilizar JavaScript para resolver problemas que puedan solucionarse correctamente con CSS.

## 3. Organización del HTML por secciones

El HTML debe estar dividido en bloques claramente identificables.

Cada sección debe utilizar comentarios de apertura y cierre con un identificador único.

Ejemplo:

<!-- SECTION: HERO - START -->
<section id="hero" class="hero">
    <!-- Contenido de la sección -->
</section>
<!-- SECTION: HERO - END -->

<!-- SECTION: ABOUT - START -->
<section id="about" class="about">
    <!-- Contenido de la sección -->
</section>
<!-- SECTION: ABOUT - END -->

<!-- SECTION: PROJECTS - START -->
<section id="projects" class="projects">
    <!-- Contenido de la sección -->
</section>
<!-- SECTION: PROJECTS - END -->

<!-- SECTION: CONTACT - START -->
<section id="contact" class="contact">
    <!-- Contenido de la sección -->
</section>
<!-- SECTION: CONTACT - END -->

Cada bloque debe ser independiente y tener una responsabilidad visual y funcional clara.

No combinar varias secciones en un mismo bloque.

Los identificadores deben ser únicos y estables.

Las secciones deben poder extraerse posteriormente y convertirse en componentes `.astro` sin tener que reestructurar todo el documento.

## 4. Convenciones de CSS

Utilizar nombres de clases descriptivos y consistentes.

Preferir nombres que representen componentes y secciones.

Ejemplo:

.hero
.hero__content
.hero__title
.hero__description
.hero__actions

.projects
.projects__grid
.project-card
.project-card__image
.project-card__title

Evitar:

- Nombres genéricos como `.box1`, `.container2` o `.item`.
- Selectores excesivamente anidados.
- Selectores dependientes de la estructura completa del documento.
- Uso excesivo de `!important`.
- Estilos duplicados.
- Valores de colores y tamaños repetidos sin necesidad.

Cada sección debe tener sus estilos claramente delimitados mediante comentarios.

Ejemplo:

/* ========================================
   HERO SECTION
======================================== */

.hero {
    /* Estilos */
}

/* ========================================
   PROJECTS SECTION
======================================== */

.projects {
    /* Estilos */
}

Mantener los estilos de cada componente agrupados.

## 5. Convenciones de JavaScript

Utilizar JavaScript moderno y modular.

Cada archivo debe tener una responsabilidad específica.

Ejemplo:

// navigation.js

export function initNavigation() {
    const menuButton = document.querySelector('[data-menu-toggle]');

    if (!menuButton) return;

    // Lógica de navegación
}

El archivo `main.js` será responsable de inicializar las funcionalidades:

import { initNavigation } from './navigation.js';
import { initAnimations } from './animations.js';

document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initAnimations();
});

Reglas adicionales:

- Comprobar que los elementos existan antes de manipularlos.
- Utilizar `addEventListener`.
- Evitar modificar el DOM innecesariamente.
- Evitar dependencias externas si JavaScript nativo es suficiente.
- Utilizar atributos `data-*` para identificar elementos interactivos.
- Evitar duplicar funcionalidades.
- Limpiar correctamente los listeners cuando corresponda.

## 6. Preparación para Astro

La maqueta debe facilitar una futura migración.

Seguir estas reglas:

1. Cada sección principal debe poder convertirse en un componente Astro.
2. Los componentes visuales reutilizables deben estar identificados.
3. No crear dependencias innecesarias entre secciones.
4. Evitar utilizar variables globales.
5. Mantener los estilos independientes del HTML.
6. Mantener la lógica JavaScript independiente de la presentación.
7. Utilizar rutas de recursos organizadas.
8. Evitar que una sección dependa de IDs internos de otra sección.
9. Mantener nombres de archivos y componentes descriptivos.

No convertir todavía el proyecto a Astro ni introducir sintaxis de Astro en esta etapa.

## 7. Diseño y experiencia de usuario

El diseño debe priorizar:

- Diseño moderno y profesional.
- Identidad visual consistente.
- Buena jerarquía visual.
- Tipografía bien seleccionada.
- Espaciados coherentes.
- Animaciones fluidas y discretas.
- Navegación intuitiva.
- Diseño responsive.
- Accesibilidad.

Evitar diseños genéricos o plantillas visuales repetitivas.

No abusar de tarjetas, sombras, bordes redondeados o gradientes.

Cada sección debe tener una intención visual clara.

## 8. Responsive design

Diseñar pensando en tres escenarios:

- Desktop.
- Tablet.
- Mobile.

No limitarse a reducir tamaños.

Adaptar la composición, navegación, tipografía, imágenes y distribución de los elementos.

Utilizar media queries organizadas y evitar duplicaciones.

No permitir scroll horizontal accidental.

## 9. Accesibilidad y buenas prácticas

- Utilizar HTML semántico.
- Utilizar atributos `alt` descriptivos.
- Mantener contraste suficiente.
- Permitir navegación mediante teclado.
- Utilizar estados `focus-visible`.
- Respetar `prefers-reduced-motion`.
- Utilizar botones para acciones y enlaces para navegación.
- Mantener jerarquía correcta de encabezados.
- No utilizar elementos interactivos sin una función real.

## 10. Reglas de ejecución

Durante la primera etapa:

- No ejecutar procesos de compilación.
- No instalar dependencias sin autorización.
- No introducir npm, Vite, React o Astro.
- Trabajar directamente con archivos estáticos.
- Mantener la web funcional al abrir `index.html` mediante un servidor estático sencillo.

Si se requiere un servidor local, utilizar una alternativa ligera como Live Server.

## 11. Reglas de modificación

Antes de modificar un archivo:

1. Revisar su contenido actual.
2. Identificar si la funcionalidad ya existe.
3. Comprobar si los estilos o scripts están separados correctamente.
4. Reutilizar código existente cuando sea posible.

No crear archivos innecesarios.

No duplicar componentes o funcionalidades.

No reescribir archivos completos cuando el cambio solicitado sea localizado.

Mantener intactas las funcionalidades que ya funcionan.

## 12. Entregables de cada sección

Cuando se construya o modifique una sección, el agente debe indicar:

1. Qué sección se modificó.
2. Qué archivo HTML contiene su estructura.
3. Qué archivo CSS contiene sus estilos.
4. Qué archivo JS contiene sus interacciones.
5. Qué componentes o elementos pueden reutilizarse.
6. Si está preparada para convertirse en un componente Astro.

Mantener actualizado un documento `PROJECT_STRUCTURE.md` cuando la arquitectura del proyecto cambie significativamente.

## 13. Regla final

La prioridad es conseguir una maqueta HTML de alta calidad, modular y completamente funcional.

No sacrificar la calidad visual por la arquitectura ni la arquitectura por la rapidez.

Cada decisión técnica debe facilitar el mantenimiento y la futura migración a Astro.

**Primero construir, después validar visualmente y finalmente modularizar para Astro.**