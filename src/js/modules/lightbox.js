/**
 * Accessible lightbox with keyboard arrows, buttons, backdrop close and
 * a horizontal swipe gesture. Triggers are anchors, so the image still
 * opens when JavaScript is unavailable.
 */
export function initLightbox() {
  const dialog = document.querySelector('[data-lightbox-dialog]');
  if (!(dialog instanceof HTMLDialogElement)) return;

  const image = dialog.querySelector('[data-lightbox-image]');
  const caption = dialog.querySelector('[data-lightbox-caption]');
  const counter = dialog.querySelector('[data-lightbox-counter]');
  const closeButton = dialog.querySelector('[data-lightbox-close]');
  const previousButton = dialog.querySelector('[data-lightbox-prev]');
  const nextButton = dialog.querySelector('[data-lightbox-next]');
  if (!(image instanceof HTMLImageElement)) return;

  const counterTemplate = dialog.getAttribute('data-counter-template') || '{current} / {total}';
  let items = [];
  let index = 0;
  let startX = 0;
  let startY = 0;
  let tracking = false;

  const paint = () => {
    const item = items[index];
    if (!item) return;
    image.src = item.full;
    image.alt = item.alt;
    if (caption) caption.textContent = item.caption;
    if (counter) {
      counter.textContent = counterTemplate
        .replace('{current}', String(index + 1))
        .replace('{total}', String(items.length));
    }
  };

  const move = (step) => {
    if (items.length === 0) return;
    index = (index + step + items.length) % items.length;
    paint();
  };

  const collect = () =>
    [...document.querySelectorAll('[data-lightbox-item]')]
      .filter((element) => element.offsetParent !== null)
      .map((element) => {
        const inner = element.querySelector('img');
        return {
          full: element.getAttribute('data-full') || element.getAttribute('href') || '',
          alt: element.getAttribute('data-alt') || inner?.alt || '',
          caption: element.getAttribute('data-caption') || ''
        };
      })
      .filter((item) => item.full !== '');

  const open = (trigger) => {
    items = collect();
    const start = items.findIndex((item) => {
      const full = trigger.getAttribute('data-full') || trigger.getAttribute('href');
      return item.full === full;
    });
    index = start >= 0 ? start : 0;
    image.removeAttribute('width');
    image.removeAttribute('height');
    paint();
    if (!dialog.open) dialog.showModal();
    closeButton?.focus();
  };

  for (const trigger of document.querySelectorAll('[data-lightbox-item]')) {
    trigger.addEventListener('click', (event) => {
      event.preventDefault();
      open(trigger);
    });
  }

  closeButton?.addEventListener('click', () => dialog.close());
  previousButton?.addEventListener('click', () => move(-1));
  nextButton?.addEventListener('click', () => move(1));

  dialog.addEventListener('click', (event) => {
    const target = event.target;
    if (target === dialog || (target instanceof Element && target.classList.contains('lightbox-shell'))) {
      dialog.close();
    }
  });

  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      move(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      move(-1);
    }
  });

  dialog.addEventListener('pointerdown', (event) => {
    tracking = true;
    startX = event.clientX;
    startY = event.clientY;
  });

  dialog.addEventListener('pointerup', (event) => {
    if (!tracking) return;
    tracking = false;
    const deltaX = event.clientX - startX;
    const deltaY = event.clientY - startY;
    if (Math.abs(deltaX) > 48 && Math.abs(deltaX) > Math.abs(deltaY) * 1.4) {
      move(deltaX > 0 ? -1 : 1);
    }
  });

  dialog.addEventListener('pointercancel', () => {
    tracking = false;
  });

  dialog.addEventListener('close', () => {
    image.removeAttribute('src');
  });
}
