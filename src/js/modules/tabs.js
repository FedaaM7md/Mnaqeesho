/**
 * Accessible tabs: click, ArrowLeft/ArrowRight, Home and End.
 * Markup contract: [data-tabs], [data-tab], [data-tab-panel].
 */
export function initTabs() {
  for (const root of document.querySelectorAll('[data-tabs]')) {
    const buttons = [...root.querySelectorAll('[data-tab]')];
    const panels = [...root.querySelectorAll('[data-tab-panel]')];
    if (buttons.length === 0 || panels.length === 0) continue;

    const activate = (id, moveFocus = false) => {
      for (const button of buttons) {
        const active = button.getAttribute('data-tab') === id;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-selected', String(active));
        button.tabIndex = active ? 0 : -1;
        if (active && moveFocus) button.focus();
      }
      for (const panel of panels) {
        panel.hidden = panel.getAttribute('data-tab-panel') !== id;
      }
    };

    for (const button of buttons) {
      button.addEventListener('click', () => activate(button.getAttribute('data-tab')));
      button.addEventListener('keydown', (event) => {
        const index = buttons.indexOf(button);
        let next = null;

        if (event.key === 'ArrowRight') next = buttons[(index + 1) % buttons.length];
        else if (event.key === 'ArrowLeft') next = buttons[(index - 1 + buttons.length) % buttons.length];
        else if (event.key === 'Home') next = buttons[0];
        else if (event.key === 'End') next = buttons[buttons.length - 1];

        if (next) {
          event.preventDefault();
          activate(next.getAttribute('data-tab'), true);
        }
      });
    }

    const selected = buttons.find((button) => button.getAttribute('aria-selected') === 'true') || buttons[0];
    activate(selected.getAttribute('data-tab'));
  }
}
