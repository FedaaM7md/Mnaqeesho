/**
 * Generic dialog and bottom-sheet behaviour. Any [data-dialog-open="id"]
 * opens the matching <dialog>; [data-dialog-close] closes its parent.
 */
export function initDialogs() {
  const dialogs = new Map();

  for (const dialog of document.querySelectorAll('dialog[data-dialog]')) {
    if (!(dialog instanceof HTMLDialogElement)) continue;
    dialogs.set(dialog.id, dialog);

    for (const button of dialog.querySelectorAll('[data-dialog-close]')) {
      button.addEventListener('click', () => dialog.close());
    }

    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  }

  for (const trigger of document.querySelectorAll('[data-dialog-open]')) {
    trigger.addEventListener('click', () => {
      const id = trigger.getAttribute('data-dialog-open');
      const dialog = dialogs.get(id) || document.getElementById(id);
      if (dialog instanceof HTMLDialogElement && !dialog.open) {
        dialog.showModal();
      }
    });
  }
}
