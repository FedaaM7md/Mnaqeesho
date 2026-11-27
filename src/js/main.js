import { initHeader } from './modules/header.js';
import { initDrawer } from './modules/drawer.js';
import { initReveal } from './modules/reveal.js';
import { initSliders } from './modules/slider.js';
import { initForms } from './modules/form.js';
import { initMenu } from './modules/menu.js';
import { initBasket } from './modules/basket.js';
import { initTimeline } from './modules/timeline.js';
import { initBranches } from './modules/branches.js';

function boot() {
  initHeader();
  initDrawer();
  initReveal();
  initSliders();
  initForms();
  initMenu();
  initBasket();
  initTimeline();
  initBranches();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
