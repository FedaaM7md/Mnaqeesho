/**
 * Open-now state for every branch card, computed in Riyadh time.
 * The schedule attribute is built from content/data/branches.json:
 * "06:00-24:00,06:00-24:00,..." with Sunday first.
 */
function riyadhClock() {
  const now = new Date();
  const utc = now.getTime() + now.getTimezoneOffset() * 60000;
  return new Date(utc + 3 * 3600000);
}

function toMinutes(value) {
  const [hour, minute] = String(value).split(':').map(Number);
  return (Number.isFinite(hour) ? hour : 0) * 60 + (Number.isFinite(minute) ? minute : 0);
}

function formatClock(minutes, locale) {
  const wrapped = ((minutes % 1440) + 1440) % 1440;
  let hour = Math.floor(wrapped / 60);
  const minute = wrapped % 60;
  let period;
  if (hour === 0) {
    hour = 12;
    period = locale === 'ar' ? 'ص' : 'am';
  } else if (hour >= 12) {
    hour = hour > 12 ? hour - 12 : 12;
    period = locale === 'ar' ? 'م' : 'pm';
  } else {
    period = locale === 'ar' ? 'ص' : 'am';
  }
  let label = `${hour}:${String(minute).padStart(2, '0')}`;
  if (locale === 'ar') {
    label = label.replace(/\d/g, (digit) => '٠١٢٣٤٥٦٧٨٩'[Number(digit)]);
  }
  return `${label} ${period}`;
}

function parseSchedule(value) {
  return String(value || '')
    .split(',')
    .map((range) => {
      const [open, close] = String(range).split('-');
      return { open: toMinutes(open), close: toMinutes(close) };
    });
}

function isInside(minutes, range) {
  if (!range) return false;
  if (range.close > range.open) return minutes >= range.open && minutes < range.close;
  return minutes >= range.open || minutes < range.close;
}

function template(value, count) {
  return String(value || '').replace('{n}', String(count));
}

export function initBranches() {
  const cards = [...document.querySelectorAll('[data-branch-card]')];
  if (cards.length === 0) return;

  const roots = [...document.querySelectorAll('[data-branches]')];
  const locale = document.documentElement.lang === 'ar' ? 'ar' : 'en';

  function update() {
    const now = riyadhClock();
    const dayIndex = now.getDay();
    const minutes = now.getHours() * 60 + now.getMinutes();
    let openCount = 0;

    for (const card of cards) {
      const schedule = parseSchedule(card.getAttribute('data-schedule'));
      const today = schedule[dayIndex];
      const yesterday = schedule[(dayIndex + 6) % 7];
      let open = today ? isInside(minutes, today) : false;

      if (!open && yesterday && yesterday.close <= yesterday.open) {
        const lateClose = yesterday.close + 1440;
        if (minutes + 1440 < lateClose) open = true;
      }

      const root =
        card.closest('[data-branches]') || document.querySelector('[data-branches]');
      const openLabel = root?.getAttribute('data-open') || 'Open now';
      const closedLabel = root?.getAttribute('data-closed') || 'Closed now';
      const opensTemplate = root?.getAttribute('data-opens-at') || 'Opens {time}';

      const status = card.querySelector('[data-branch-status]');
      if (status) {
        status.textContent = open
          ? openLabel
          : today && minutes < today.open
            ? opensTemplate.replace('{time}', formatClock(today.open, locale))
            : closedLabel;
        status.setAttribute('data-state', open ? 'open' : 'closed');
      }

      if (open) openCount += 1;

      if (today) {
        for (const row of card.querySelectorAll('[data-day-index]')) {
          row.classList.toggle('is-today', Number(row.getAttribute('data-day-index')) === dayIndex);
        }
        const todayNode = card.querySelector('[data-branch-today]');
        if (todayNode) {
          todayNode.textContent = `${formatClock(today.open, locale)} – ${formatClock(today.close, locale)}`;
        }
      }
    }

    for (const root of roots) {
      const counter = root.querySelector('[data-open-count]');
      if (!counter) continue;
      const countTemplate = root.getAttribute('data-count-template') || '{n} open now';
      const oneOpen = root.getAttribute('data-count-one') || '';
      const allClosed = root.getAttribute('data-all-closed') || '';
      counter.textContent =
        openCount === 0
          ? allClosed
          : openCount === 1 && oneOpen
            ? oneOpen
            : template(countTemplate, openCount);
      const note = root.querySelector('[data-closed-note]');
      if (note) note.hidden = openCount !== 0;
    }
  }

  update();
  let timer = 0;
  timer = window.setInterval(() => {
    if (!document.hidden) update();
  }, 60000);
  window.addEventListener('pagehide', () => window.clearInterval(timer), { once: true });

}
