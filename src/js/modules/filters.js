/**
 * Small filtering and search helper.
 *
 * Markup contract:
 *   [data-filter-root][data-status-template="{n} items"]
 *   [data-filter="value"] buttons with aria-pressed
 *   [data-filter-search]
 *   [data-filter-item][data-tags="one two"][data-search-text="..."]
 *   [data-filter-status], [data-filter-empty]
 */
export function initFilters() {
  for (const root of document.querySelectorAll('[data-filter-root]')) {
    const buttons = [...root.querySelectorAll('[data-filter]')];
    const items = [...root.querySelectorAll('[data-filter-item]')];
    const search = root.querySelector('[data-filter-search]');
    const status = root.querySelector('[data-filter-status]');
    const empty = root.querySelector('[data-filter-empty]');
    if (items.length === 0) continue;

    const template = root.getAttribute('data-status-template') || '{n}';
    const initial = buttons.find((button) => button.getAttribute('aria-pressed') === 'true') || buttons[0];
    let active = initial ? initial.getAttribute('data-filter') : 'all';
    let query = '';
    let timer = 0;

    const update = () => {
      let visible = 0;

      for (const item of items) {
        const tags = (item.getAttribute('data-tags') || '').split(/\s+/).filter(Boolean);
        const haystack = (item.getAttribute('data-search-text') || item.textContent || '').toLocaleLowerCase();
        const matchesFilter = active === 'all' || tags.includes(active);
        const matchesQuery = query === '' || haystack.includes(query);
        const show = matchesFilter && matchesQuery;
        item.hidden = !show;
        if (show) visible += 1;
      }

      if (status) status.textContent = template.replace('{n}', String(visible));
      if (empty) empty.hidden = visible !== 0;
    };

    for (const button of buttons) {
      button.addEventListener('click', () => {
        active = button.getAttribute('data-filter');
        for (const other of buttons) {
          other.setAttribute('aria-pressed', String(other === button));
        }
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

    update();
  }
}
