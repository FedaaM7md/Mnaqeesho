/**
 * Tiny toast queue. Creates its own polite live region when the page does
 * not provide one. Text only: no HTML injection.
 */
export function toast(message, options = {}) {
  if (!message) return;
  let region = document.querySelector('[data-toast-region]');

  if (!(region instanceof HTMLElement)) {
    region = document.createElement('div');
    region.className = 'toast-region';
    region.setAttribute('data-toast-region', '');
    region.setAttribute('role', 'status');
    region.setAttribute('aria-live', 'polite');
    document.body.append(region);
  }

  const item = document.createElement('p');
  item.className = 'toast';
  item.textContent = message;
  if (options.tone) item.dataset.tone = options.tone;
  region.append(item);

  const duration = Number(options.duration || 4200);
  window.setTimeout(() => {
    item.remove();
  }, duration);
}
