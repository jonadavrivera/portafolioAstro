/**
 * GSAP, ScrollTrigger, ScrollToPlugin y Lenis viven en el bundle del sitio.
 * Se publican en window porque el hero y las secciones todavía leen esos globales.
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

window.gsap = gsap;
window.ScrollTrigger = ScrollTrigger;
window.ScrollToPlugin = ScrollToPlugin;
window.Lenis = Lenis;
