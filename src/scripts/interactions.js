/**
 * Interacciones ligeras independientes del motor CORE.
 */

import { initAboutBuilder } from "./about-builder.js";
import { initExperiencePipeline } from "./experience-pipeline.js";
import { initProjectsGallery } from "./projects-gallery.js";
import { initClosingPipeline, initContactDialog } from "./closing-pipeline.js";
import { initNavigation } from "./navigation.js";

export function initInteractions() {
  window.__aboutBuilder = initAboutBuilder();
  initExperiencePipeline();
  initProjectsGallery();
  initContactDialog();
  initClosingPipeline();
  initNavigation();
}
