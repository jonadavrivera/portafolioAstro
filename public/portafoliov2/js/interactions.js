/**
 * Interacciones ligeras independientes del motor CORE.
 */

import { initAboutBuilder } from "./about-builder.js?v=certs-14";
import { initExperiencePipeline } from "./experience-pipeline.js";
import { initProjectsGallery } from "./projects-gallery.js";
import { initClosingPipeline } from "./closing-pipeline.js?v=certs-14";

export function initInteractions() {
  initAboutBuilder();
  initExperiencePipeline();
  initProjectsGallery();
  initClosingPipeline();
}
