/**
 * Menu search, badge filter and category filter, plus the size chooser.
 * Everything is progressive enhancement: without JavaScript the complete
 * menu is still readable and every price is printed.
 */
export function initMenu() {
  const root = document.querySelector('[data-menu-root]');
  if (!root) return;

  const sections = [...root.querySelectorAll('[data-menu-section]')];
  const items = [...root.querySelectorAll('[data-menu-item]')];
  const categoryButtons = [...document.querySelectorAll('.menu-cat[data-cat]')];
  const badgeButtons = [...document.querySelectorAll('[data-badge]')];
  const search = document.querySelector('[data-menu-search]');
  const status = document.querySelector('[data-menu-status]');
  const empty = root.querySelector('[data-menu-empty]');
  const resetButtons = [...document.querySelectorAll('[data-menu-reset]')];
  const statusTemplate = root.getAttribute('data-status-template') || '{n}';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let category = 'all';
  let badge = 'all';
  let query = '';
  let timer = 0;

  function hashCategory() {
    const match = window.location.hash.match(/^#cat-([a-z0-9-]+)$/i);
    if (!match) return null;
    return sections.some((section) => section.getAttribute('data-cat') === match[1])
      ? match[1]
      : null;
  }

  const initialCategory = hashCategory();
  if (initialCategory) category = initialCategory;

  function setPressed(button, pressed) {
    button.setAttribute('aria-pressed', String(pressed));
    button.classList.toggle('is-active', pressed);
  }

  function update() {
    let visible = 0;

    for (const item of items) {
      const tags = (item.getAttribute('data-badges') || '').split(/\s+/).filter(Boolean);
      const haystack = (item.getAttribute('data-search-text') || item.textContent || '').toLocaleLowerCase();
      const matchesCategory = category === 'all' || item.getAttribute('data-cat') === category;
      const matchesBadge = badge === 'all' || tags.includes(badge);
      const matchesQuery = query === '' || haystack.includes(query);
      const show = matchesCategory && matchesBadge && matchesQuery;
      item.hidden = !show;
      if (show) visible += 1;
    }

    for (const section of sections) {
      const meta = section.querySelectorAll('[data-menu-item]');
      let sectionVisible = 0;
      for (const item of meta) if (!item.hidden) sectionVisible += 1;
      section.hidden = sectionVisible === 0;
    }

    if (status) status.textContent = statusTemplate.replace('{n}', String(visible));
    if (empty) empty.hidden = visible !== 0;

    for (const button of categoryButtons) {
      setPressed(button, button.getAttribute('data-cat') === category);
    }
    for (const button of badgeButtons) {
      setPressed(button, button.getAttribute('data-badge') === badge);
    }

    const active = category !== 'all' || badge !== 'all' || query !== '';
    for (const button of resetButtons) button.hidden = !active;
  }

  for (const button of categoryButtons) {
    button.addEventListener('click', () => {
      category = button.getAttribute('data-cat') || 'all';
      update();
      if (category === 'all') {
        window.scrollTo({
          top: root.offsetTop - 140,
          behavior: reduceMotion.matches ? 'auto' : 'smooth'
        });
      } else {
        const section = document.getElementById(`cat-${category}`);
        section?.scrollIntoView({
          behavior: reduceMotion.matches ? 'auto' : 'smooth',
          block: 'start'
        });
      }
    });
  }

  for (const button of badgeButtons) {
    button.addEventListener('click', () => {
      badge = button.getAttribute('data-badge') || 'all';
      update();
    });
  }

  if (search instanceof HTMLInputElement) {
    search.addEventListener('input', () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        query = search.value.trim().toLocaleLowerCase();
        update();
      }, 120);
    });
    search.addEventListener('search', () => {
      query = search.value.trim().toLocaleLowerCase();
      update();
    });
    search.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && search.value !== '') {
        search.value = '';
        query = '';
        update();
      }
    });
  }

  for (const button of resetButtons) {
    button.addEventListener('click', () => {
      category = 'all';
      badge = 'all';
      query = '';
      if (search instanceof HTMLInputElement) search.value = '';
      update();
    });
  }

  root.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const chip = target.closest('.size-chip');
    if (chip) {
      const card = chip.closest('.menu-item');
      if (!card) return;
      for (const other of card.querySelectorAll('.size-chip')) {
        const selected = other === chip;
        other.classList.toggle('is-selected', selected);
        other.setAttribute('aria-pressed', String(selected));
      }
      const priceNode = card.querySelector('[data-price-for]');
      if (priceNode) priceNode.textContent = chip.getAttribute('data-price') || '';
    }
  });

  update();

  if (initialCategory) {
    window.requestAnimationFrame(() => {
      const section = document.getElementById(`cat-${initialCategory}`);
      section?.scrollIntoView({ behavior: 'auto', block: 'start' });
    });
  }
}
