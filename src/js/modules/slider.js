/**
 * Scroll-snap slider with arrows and dots. Uses the native horizontal
 * scroll container, so touch swipe and RTL both work without transforms.
 */
export function initSliders() {
  for (const root of document.querySelectorAll('[data-slider]')) {
    const track = root.querySelector('[data-slider-track]');
    const slides = [...root.querySelectorAll('[data-slide]')];
    const previous = root.querySelector('[data-slider-prev]');
    const next = root.querySelector('[data-slider-next]');
    const dots = root.querySelector('[data-slider-dots]');
    if (!(track instanceof HTMLElement) || slides.length === 0) continue;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const gotoLabel = root.getAttribute('data-goto-label') || 'Go to slide';
    const dotButtons = [];
    let activeIndex = -1;
    let frame = 0;

    if (dots) {
      slides.forEach((slide, index) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'slider-dot';
        dot.setAttribute('aria-label', `${gotoLabel} ${index + 1}`);
        dot.addEventListener('click', () => goTo(index));
        dots.append(dot);
        dotButtons.push(dot);
      });
    }

    const goTo = (index) => {
      const target = Math.max(0, Math.min(slides.length - 1, index));
      slides[target].scrollIntoView({
        behavior: reduceMotion.matches ? 'auto' : 'smooth',
        block: 'nearest',
        inline: 'start'
      });
      setActive(target);
    };

    const setActive = (index) => {
      if (index === activeIndex) return;
      activeIndex = index;
      dotButtons.forEach((dot, dotIndex) => {
        if (dotIndex === index) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
    };

    const detectActive = () => {
      frame = 0;
      const trackRect = track.getBoundingClientRect();
      const rtl = window.getComputedStyle(track).direction === 'rtl';
      const startEdge = rtl ? trackRect.right : trackRect.left;
      let closest = 0;
      let distance = Number.POSITIVE_INFINITY;

      slides.forEach((slide, index) => {
        const rect = slide.getBoundingClientRect();
        const slideStart = rtl ? rect.right : rect.left;
        const current = Math.abs(slideStart - startEdge);
        if (current < distance) {
          distance = current;
          closest = index;
        }
      });

      setActive(closest);
    };

    track.addEventListener(
      'scroll',
      () => {
        if (frame) return;
        frame = window.requestAnimationFrame(detectActive);
      },
      { passive: true }
    );

    previous?.addEventListener('click', () => {
      goTo(activeIndex <= 0 ? slides.length - 1 : activeIndex - 1);
    });

    next?.addEventListener('click', () => {
      goTo(activeIndex >= slides.length - 1 ? 0 : activeIndex + 1);
    });

    detectActive();
  }
}
