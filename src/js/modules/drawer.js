/**
 * Mobile drawer built on the native dialog element: focus trapping and
 * Escape come from the platform, the slide direction from logical CSS.
 */
export function initDrawer() {
  const dialog = document.querySelector('[data-drawer]');
  if (!(dialog instanceof HTMLDialogElement)) return;

  const toggles = [...document.querySelectorAll('[data-drawer-open]')];
  const syncExpanded = (value) => {
    for (const toggle of toggles) {
      toggle.setAttribute('aria-expanded', String(value));
    }
  };

  const open = () => {
    if (!dialog.open) dialog.showModal();
    syncExpanded(true);
  };

  const close = () => {
    if (dialog.open) dialog.close();
  };

  for (const toggle of toggles) {
    toggle.addEventListener('click', () => {
      if (dialog.open) close();
      else open();
    });
  }

  for (const button of dialog.querySelectorAll('[data-drawer-close]')) {
    button.addEventListener('click', close);
  }

  for (const link of dialog.querySelectorAll('[data-drawer-link]')) {
    link.addEventListener('click', close);
  }

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) close();
  });

  dialog.addEventListener('close', () => syncExpanded(false));

  const desktop = window.matchMedia('(min-width: 960px)');
  desktop.addEventListener('change', (event) => {
    if (event.matches) close();
  });
}
