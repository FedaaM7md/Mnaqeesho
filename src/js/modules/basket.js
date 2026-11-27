import { toast } from './toast.js';

const MAX_QTY = 99;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => {
    if (character === '&') return '&amp;';
    if (character === '<') return '&lt;';
    if (character === '>') return '&gt;';
    if (character === '"') return '&quot;';
    return '&#39;';
  });
}

function safeImage(value) {
  const source = String(value || '');
  return source.startsWith('/visuals/') ? source : '/visuals/hero-oven.svg';
}

function parseOptions(value) {
  try {
    const parsed = JSON.parse(value || '[]');
    if (!Array.isArray(parsed)) return [];
    const arabic = document.documentElement.lang === 'ar';
    return parsed
      .filter((option) => option && typeof option === 'object')
      .map((option) => {
        const fallback = typeof option.label === 'string' ? option.label : '';
        const labelAr = String(option.labelAr || fallback);
        const labelEn = String(option.labelEn || fallback);
        return {
          code: String(option.code || ''),
          label: arabic ? labelAr : labelEn,
          labelAr,
          labelEn,
          price: Number(option.price) || 0
        };
      });
  } catch {
    return [];
  }
}

function cleanLine(value) {
  if (!value || typeof value !== 'object') return null;
  const sku = String(value.sku || '').trim();
  const name = String(value.name || '').trim();
  if (!sku || !name) return null;
  const price = Number(value.price);
  const options = parseOptions(JSON.stringify(value.options || []));
  return {
    sku,
    name,
    nameAr: String(value.nameAr || name),
    nameEn: String(value.nameEn || name),
    price: Number.isFinite(price) ? price : 0,
    sizeCode: String(value.sizeCode || ''),
    sizeLabel: String(value.sizeLabel || ''),
    sizeLabelAr: String(value.sizeLabelAr || value.sizeLabel || ''),
    sizeLabelEn: String(value.sizeLabelEn || value.sizeLabel || ''),
    options,
    qty: Math.max(1, Math.min(MAX_QTY, Number(value.qty) || 1)),
    note: String(value.note || '').slice(0, 120),
    image: safeImage(value.image)
  };
}

function normalizeList(value) {
  if (!Array.isArray(value)) return [];
  return value.map(cleanLine).filter(Boolean);
}

export function initBasket() {
  const dialog = document.querySelector('[data-basket]');
  if (!(dialog instanceof HTMLDialogElement)) return;

  const key = document.body?.getAttribute('data-basket-key') || 'mnaqeesho-basket-v1';
  const currency = document.body?.getAttribute('data-currency') || '';
  const data = dialog.dataset;
  const labels = {
    size: data.labelSize || '',
    qty: data.labelQty || '',
    note: data.labelNote || '',
    notePlaceholder: data.labelNotePlaceholder || '',
    remove: data.labelRemove || '',
    decrease: data.labelDecrease || '',
    increase: data.labelIncrease || '',
    total: data.labelTotal || '',
    branch: data.labelBranch || '',
    pickup: data.labelPickup || '',
    delivery: data.labelDelivery || '',
    name: data.labelName || '',
    phone: data.labelPhone || '',
    address: data.labelAddress || '',
    subtotal: data.labelSubtotal || '',
    deliveryNote: data.labelDeliveryNote || '',
    lineNote: data.labelLineNote || '',
    order: data.labelOrder || '',
    orderAr: data.labelOrderAr || data.labelOrder || '',
    orderEn: data.labelOrderEn || data.labelOrder || '',
    mode: data.labelMode || '',
    freeNote: data.labelFreeNote || '',
    added: data.labelAdded || '',
    removed: data.labelRemoved || '',
    required: data.labelRequired || '',
    phoneError: data.labelPhoneError || '',
    emptyCount: data.emptyCount || ''
  };

  const linesBox = dialog.querySelector('[data-basket-lines]');
  const emptyBox = dialog.querySelector('[data-basket-empty]');
  const summary = dialog.querySelector('[data-basket-summary]');
  const clearButton = dialog.querySelector('[data-basket-clear]');
  const subtotalNode = dialog.querySelector('[data-basket-subtotal]');
  const totalNode = dialog.querySelector('[data-basket-total]');
  const content = dialog.querySelector('[data-basket-content]');
  const success = dialog.querySelector('[data-basket-success]');
  const fallback = dialog.querySelector('[data-basket-fallback]');
  const branchSelect = dialog.querySelector('[data-basket-branch]');
  const nameInput = dialog.querySelector('[data-basket-name]');
  const phoneInput = dialog.querySelector('[data-basket-phone]');
  const addressField = dialog.querySelector('[data-basket-address]');
  const addressInput = dialog.querySelector('[data-basket-address-input]');
  const summaryError = dialog.querySelector('[data-basket-error-summary]');
  const sendButton = dialog.querySelector('[data-basket-send]');

  const memory = { value: null };

  function readStorage() {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return memory.value;
    }
  }

  function writeStorage(value) {
    memory.value = value;
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Private browsing keeps the basket in memory for this page only.
    }
  }

  let items = [];
  try {
    items = normalizeList(JSON.parse(readStorage() || '[]'));
  } catch {
    items = [];
  }

  const count = () => items.reduce((total, line) => total + line.qty, 0);
  const subtotal = () => items.reduce((total, line) => total + line.price * line.qty, 0);

  function persist() {
    writeStorage(JSON.stringify(items));
    paintCounters();
    document.dispatchEvent(
      new CustomEvent('basket:change', {
        detail: { items: items.map((line) => ({ ...line })), count: count(), subtotal: subtotal() }
      })
    );
  }

  function paintCounters() {
    const value = String(count());
    for (const counter of document.querySelectorAll('[data-basket-count]')) {
      counter.textContent = value;
      counter.hidden = count() === 0;
    }
    for (const trigger of document.querySelectorAll('[data-basket-open]')) {
      const template = trigger.getAttribute('data-count-template');
      const empty = trigger.getAttribute('data-empty-count');
      if (!template) continue;
      trigger.setAttribute(
        'aria-label',
        count() === 0 && empty ? empty : template.replace('{n}', value)
      );
    }
  }

  function lineHtml(line, index) {
    const optionList = line.options.length
      ? line.options
          .map(
            (option) =>
              `<option value="${escapeHtml(option.code)}" data-price="${Number(option.price)}" data-label="${escapeHtml(option.label)}" data-label-ar="${escapeHtml(option.labelAr)}" data-label-en="${escapeHtml(option.labelEn)}"${option.code === line.sizeCode ? ' selected' : ''}>${escapeHtml(option.label)}</option>`
          )
          .join('')
      : '';

    const sizeControl =
      line.options.length > 1
        ? `<label>${escapeHtml(labels.size)}
            <select data-line-size>${optionList}</select>
          </label>`
        : line.sizeLabel
          ? `<span class="basket-size-static">${escapeHtml(line.sizeLabel)}</span>`
          : '';

    return `<article class="basket-line" data-line-index="${index}">
      <div class="basket-line-media">
        <img src="${escapeHtml(line.image)}" alt="" width="120" height="120" loading="lazy" decoding="async">
      </div>
      <div class="basket-line-main">
        <div class="basket-line-top">
          <h3>${escapeHtml(line.name)}</h3>
          <button class="basket-remove" type="button" data-line-remove aria-label="${escapeHtml(labels.remove)}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="m6 6 12 12M18 6 6 18"/></svg>
          </button>
        </div>
        <div class="basket-line-meta">
          ${sizeControl}
          <span class="basket-line-price">${line.price * line.qty} <span class="currency">${escapeHtml(currency)}</span></span>
        </div>
        <div class="basket-line-meta">
          <span class="qty-stepper">
            <button type="button" data-line-dec aria-label="${escapeHtml(labels.decrease)}">−</button>
            <span>${line.qty}</span>
            <button type="button" data-line-inc aria-label="${escapeHtml(labels.increase)}">+</button>
          </span>
        </div>
        <label class="basket-line-note">
          <span>${escapeHtml(labels.note)}</span>
          <input type="text" maxlength="120" value="${escapeHtml(line.note)}" placeholder="${escapeHtml(labels.notePlaceholder)}" data-line-note>
        </label>
      </div>
    </article>`;
  }

  function render() {
    const hasItems = items.length > 0;
    if (linesBox) linesBox.innerHTML = items.map(lineHtml).join('');
    if (emptyBox) emptyBox.hidden = hasItems;
    if (summary) summary.hidden = !hasItems;
    if (clearButton) clearButton.hidden = !hasItems;
    if (subtotalNode) subtotalNode.textContent = String(subtotal());
    if (totalNode) totalNode.textContent = String(subtotal());
    paintCounters();
  }

  function dedupe() {
    const merged = [];
    for (const line of items) {
      const existing = merged.find(
        (entry) => entry.sku === line.sku && entry.sizeCode === line.sizeCode
      );
      if (existing) {
        existing.qty = Math.min(MAX_QTY, existing.qty + line.qty);
        if (!existing.note && line.note) existing.note = line.note;
      } else {
        merged.push(line);
      }
    }
    items = merged;
  }

  function add(button) {
    const card = button.closest('.menu-item') || button.closest('.dish-card');
    const selected = card?.querySelector('.size-chip.is-selected');
    const options = parseOptions(button.getAttribute('data-size-options'));

    let price = Number(button.getAttribute('data-price')) || 0;
    let sizeCode = button.getAttribute('data-size-code') || '';
    let sizeLabel = button.getAttribute('data-size-label') || '';
    let sizeLabelAr = button.getAttribute('data-size-label-ar') || sizeLabel;
    let sizeLabelEn = button.getAttribute('data-size-label-en') || sizeLabel;

    if (selected) {
      price = Number(selected.getAttribute('data-price')) || price;
      sizeCode = selected.getAttribute('data-size-code') || sizeCode;
      sizeLabel = selected.getAttribute('data-size-label') || sizeLabel;
      sizeLabelAr = selected.getAttribute('data-size-label-ar') || sizeLabel;
      sizeLabelEn = selected.getAttribute('data-size-label-en') || sizeLabel;
    }

    const line = cleanLine({
      sku: button.getAttribute('data-sku'),
      name: button.getAttribute('data-name'),
      nameAr: button.getAttribute('data-name-ar'),
      nameEn: button.getAttribute('data-name-en'),
      price,
      sizeCode,
      sizeLabel,
      sizeLabelAr,
      sizeLabelEn,
      options,
      qty: 1,
      note: '',
      image: button.getAttribute('data-image')
    });

    if (!line) return;

    const existing = items.find((item) => item.sku === line.sku && item.sizeCode === line.sizeCode);
    if (existing) existing.qty = Math.min(MAX_QTY, existing.qty + 1);
    else items.push(line);

    persist();
    render();
    toast(labels.added);
  }

  function lineIndex(target) {
    const line = target.closest('[data-line-index]');
    return line ? Number(line.getAttribute('data-line-index')) : -1;
  }

  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const addButton = target.closest('[data-add-item]');
    if (addButton) {
      event.preventDefault();
      add(addButton);
      return;
    }

    const openButton = target.closest('[data-basket-open]');
    if (openButton) {
      event.preventDefault();
      if (!dialog.open) dialog.showModal();
      render();
      dialog.querySelector('[data-basket-close]')?.focus();
      return;
    }

    const closeButton = target.closest('[data-basket-close]');
    if (closeButton) {
      if (dialog.open) dialog.close();
      return;
    }

    if (!dialog.open) return;

    const remove = target.closest('[data-line-remove]');
    if (remove) {
      const index = lineIndex(remove);
      if (index >= 0) {
        items.splice(index, 1);
        persist();
        render();
        toast(labels.removed);
      }
      return;
    }

    const decrease = target.closest('[data-line-dec]');
    if (decrease) {
      const index = lineIndex(decrease);
      if (index >= 0) {
        items[index].qty -= 1;
        if (items[index].qty <= 0) items.splice(index, 1);
        persist();
        render();
      }
      return;
    }

    const increase = target.closest('[data-line-inc]');
    if (increase) {
      const index = lineIndex(increase);
      if (index >= 0) {
        items[index].qty = Math.min(MAX_QTY, items[index].qty + 1);
        persist();
        render();
      }
      return;
    }

    if (target.closest('[data-basket-clear]')) {
      items = [];
      persist();
      render();
      return;
    }

    if (target.closest('[data-basket-send]')) {
      send();
    }
  });

  dialog.addEventListener('change', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    if (target.matches('[data-line-size]')) {
      const index = lineIndex(target);
      if (index < 0) return;
      const option = target.selectedOptions[0];
      const line = items[index];
      line.sizeCode = target.value;
      line.price = Number(option?.getAttribute('data-price')) || line.price;
      line.sizeLabel = option?.getAttribute('data-label') || '';
      line.sizeLabelAr = option?.getAttribute('data-label-ar') || line.sizeLabel;
      line.sizeLabelEn = option?.getAttribute('data-label-en') || line.sizeLabel;
      dedupe();
      persist();
      render();
      return;
    }

    if (target.matches('[data-basket-mode]')) {
      const delivery = target.value === 'delivery';
      if (addressField) addressField.hidden = !delivery;
      if (addressInput) {
        addressInput.required = delivery;
        if (!delivery) {
          addressInput.removeAttribute('aria-invalid');
          const error = dialog.querySelector('[data-basket-error="address"]');
          if (error) error.textContent = '';
        }
      }
    }
  });

  dialog.addEventListener('input', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.matches('[data-line-note]')) {
      const index = lineIndex(target);
      if (index >= 0) {
        items[index].note = target.value.slice(0, 120);
        persist();
      }
    }
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener('close', () => {
    if (success) success.hidden = true;
    if (content) content.hidden = false;
    render();
  });

  function setError(field, message) {
    if (!field) return;
    const wrap = field.closest('.field');
    const node = wrap?.querySelector('[data-basket-error]');
    if (message) {
      field.setAttribute('aria-invalid', 'true');
      if (node) node.textContent = message;
    } else {
      field.removeAttribute('aria-invalid');
      if (node) node.textContent = '';
    }
  }

  function validPhone(value) {
    const digits = String(value).replace(/[^\d]/g, '');
    return digits.length >= 9 && /^[+\d][\d\s\-()]*$/.test(String(value).trim());
  }

  function send() {
    if (items.length === 0) return;
    if (summaryError) {
      summaryError.hidden = true;
      summaryError.textContent = '';
    }

    let firstInvalid = null;
    if (!nameInput?.value.trim()) {
      setError(nameInput, labels.required);
      firstInvalid = firstInvalid || nameInput;
    } else {
      setError(nameInput, '');
    }

    if (!phoneInput || !validPhone(phoneInput.value)) {
      setError(phoneInput, labels.phoneError);
      firstInvalid = firstInvalid || phoneInput;
    } else {
      setError(phoneInput, '');
    }

    const delivery = dialog.querySelector('[data-basket-mode]:checked')?.value === 'delivery';
    if (delivery && addressInput && !addressInput.value.trim()) {
      setError(addressInput, labels.required);
      firstInvalid = firstInvalid || addressInput;
    } else if (addressInput) {
      setError(addressInput, '');
    }

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const branchOption = branchSelect?.selectedOptions[0];
    const branchName = branchOption?.getAttribute('data-branch-name') || branchOption?.textContent || '';
    const modeLabel = delivery ? labels.delivery : labels.pickup;
    const lines = [];

    lines.push(`${labels.orderAr} / ${labels.orderEn}`);
    lines.push('');
    lines.push(`${labels.branch}: ${branchName}`);
    lines.push(`${labels.mode}: ${modeLabel}`);
    lines.push(`${labels.name}: ${nameInput.value.trim()}`);
    lines.push(`${labels.phone}: ${phoneInput.value.trim()}`);
    if (delivery && addressInput) lines.push(`${labels.address}: ${addressInput.value.trim()}`);
    lines.push('');
    lines.push(`— ${labels.order} —`);

    items.forEach((line, index) => {
      const sizeAr = line.sizeLabelAr ? ` (${line.sizeLabelAr} / ${line.sizeLabelEn})` : '';
      lines.push(
        `${index + 1}. ${line.qty}× ${line.nameAr} / ${line.nameEn}${sizeAr} — ${line.price * line.qty} ${currency}`
      );
      if (line.note.trim()) lines.push(`   ${labels.lineNote}: ${line.note.trim()}`);
    });

    lines.push('');
    lines.push(`${labels.total}: ${subtotal()} ${currency}`);
    lines.push(labels.freeNote);
    if (delivery) lines.push(labels.deliveryNote);

    const number = String(data.waNumber || '').replace(/[^\d]/g, '');
    const url = `https://wa.me/${number}?text=${encodeURIComponent(lines.join('\n'))}`;

    if (fallback instanceof HTMLAnchorElement) fallback.href = url;
    window.open(url, '_blank', 'noopener');

    items = [];
    persist();
    if (content) content.hidden = true;
    if (success) {
      success.hidden = false;
      success.focus({ preventScroll: true });
    }
    if (sendButton instanceof HTMLButtonElement) sendButton.disabled = false;
    render();
  }

  render();

  const initialHash = window.location.hash;
  if (initialHash === '#basket') {
    dialog.showModal();
    render();
  }

  // Keep the last-open state of the address field consistent on reload.
  if (addressInput) {
    const deliveryChecked = dialog.querySelector('[data-basket-mode][value="delivery"]')?.checked;
    addressInput.required = Boolean(deliveryChecked);
  }
}
