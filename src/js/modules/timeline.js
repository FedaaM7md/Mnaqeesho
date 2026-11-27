/**
 * Marks the bake batch that is in the oven now (Riyadh time) and the next
 * one, using the `data-start` minute of each slot in the signature timeline.
 */
export function initTimeline() {
  const root = document.querySelector('[data-bake-timeline]');
  if (!root) return;

  const slots = [...root.querySelectorAll('[data-bake-slot]')]
    .map((element) => ({
      element,
      start: Number(element.getAttribute('data-start')) || 0,
      title: element.getAttribute('data-slot-title') || '',
      nowBadge: element.querySelector('[data-bake-now]'),
      nextBadge: element.querySelector('[data-bake-next]')
    }))
    .sort((a, b) => a.start - b.start);
  if (slots.length === 0) return;

  const statusNode = root.querySelector('[data-bake-status-text]');
  const statusNow = root.getAttribute('data-status-now') || '{item}';
  const statusNext = root.getAttribute('data-status-next') || '{item}';
  const statusClosed = root.getAttribute('data-status-closed') || '';

  function update() {
    const now = new Date();
    const utc = now.getTime() + now.getTimezoneOffset() * 60000;
    const riyadh = new Date(utc + 3 * 3600000);
    const minutes = riyadh.getHours() * 60 + riyadh.getMinutes();

    let current = null;
    let next = null;

    for (const slot of slots) {
      if (minutes >= slot.start && minutes < slot.start + 120) current = slot;
      if (!next && slot.start > minutes) next = slot;
    }

    for (const slot of slots) {
      slot.element.classList.remove('is-now', 'is-next');
      if (slot.nowBadge) slot.nowBadge.hidden = true;
      if (slot.nextBadge) slot.nextBadge.hidden = true;
    }

    if (current) {
      current.element.classList.add('is-now');
      if (current.nowBadge) current.nowBadge.hidden = false;
      if (statusNode) statusNode.textContent = statusNow.replace('{item}', current.title);
      return;
    }

    if (next) {
      next.element.classList.add('is-next');
      if (next.nextBadge) next.nextBadge.hidden = false;
      if (statusNode) statusNode.textContent = statusNext.replace('{item}', next.title);
      return;
    }

    if (statusNode) statusNode.textContent = statusClosed;
  }

  update();
  const timer = window.setInterval(() => {
    if (!document.hidden) update();
  }, 60000);
  window.addEventListener('pagehide', () => window.clearInterval(timer), { once: true });
}
