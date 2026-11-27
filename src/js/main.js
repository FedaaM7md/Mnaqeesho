import { initDrawer } from './modules/drawer.js';
import { initDialogs } from './modules/dialog.js';
import { initTabs } from './modules/tabs.js';
import { initFilters } from './modules/filters.js';
import { initSliders } from './modules/slider.js';
import { initLightbox } from './modules/lightbox.js';
import { initForms } from './modules/form.js';
import { initCart } from './modules/cart.js';
import { initReveal } from './modules/reveal.js';
import { initHeader } from './modules/header.js';

function boot() {
  initHeader();
  initDrawer();
  initDialogs();
  initTabs();
  initFilters();
  initSliders();
  initLightbox();
  initForms();
  initCart();
  initReveal();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
