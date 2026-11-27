/**
 * Quiet header state when the page scrolls.
 */
export function initHeader() {
  const header = document.querySelector('[data-site-header]');
  if (!(header instanceof HTMLElement)) return;

  let frame = 0;
  const update = () => {
    frame = 0;
    header.classList.toggle('is-scrolled', window.scrollY > 10);
  };

  const onScroll = () => {
    if (frame) return;
    frame = window.requestAnimationFrame(update);
  };

  update();
  window.addEventListener('scroll', onScroll, { passive: true });
}
