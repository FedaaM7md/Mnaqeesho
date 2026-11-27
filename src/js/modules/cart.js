import { toast } from './toast.js';

const memory = new Map();

function storageRead(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}

function storageWrite(key, value) {
  memory.set(key, value);
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Private browsing or a quota error: the in-memory copy keeps the demo alive.
  }
}

function cleanItem(item) {
  if (!item || typeof item !== 'object') return null;
  const id = String(item.id || '').trim();
  if (!id) return null;
  const price = Number(item.price);
  return {
    id,
    name: String(item.name || '').trim(),
    price: Number.isFinite(price) ? price : 0,
    qty: Math.max(1, Math.min(999, Number(item.qty) || 1)),
    variant: String(item.variant || '').trim(),
    image: String(item.image || '').trim()
  };
}

function parseItems(value) {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(cleanItem).filter(Boolean);
  } catch {
    return [];
  }
}

/**
 * Safe localStorage cart. All reads and writes are guarded; when storage is
 * unavailable the cart falls back to memory for the current page.
 */
export function createCart(key, options = {}) {
  const storageKey = String(key || 'site-cart');
  let items = parseItems(storageRead(storageKey));
  const listeners = new Set();

  const snapshot = () => items.map((item) => ({ ...item }));

  const emit = () => {
    storageWrite(storageKey, JSON.stringify(items));
    const copy = snapshot();
    for (const listener of listeners) listener(copy);
    document.dispatchEvent(
      new CustomEvent('cart:change', {
        detail: { key: storageKey, items: copy, count: count(), subtotal: subtotal() }
      })
    );
  };

  const find = (id, variant = '') =>
    items.find((item) => item.id === String(id) && item.variant === String(variant));

  const count = () => items.reduce((total, item) => total + item.qty, 0);
  const subtotal = () => items.reduce((total, item) => total + item.price * item.qty, 0);

  const cart = {
    key: storageKey,
    currency: options.currency || '',
    items: snapshot,
    count,
    subtotal,
    add(item, quantity = 1) {
      const clean = cleanItem({ ...item, qty: quantity });
      if (!clean) return null;
      const existing = find(clean.id, clean.variant);
      if (existing) {
        existing.qty = Math.min(999, existing.qty + clean.qty);
        existing.name = clean.name || existing.name;
        existing.price = clean.price || existing.price;
        existing.image = clean.image || existing.image;
      } else {
        items.push(clean);
      }
      emit();
      return snapshot();
    },
    setQty(id, quantity, variant = '') {
      const item = find(id, variant);
      if (!item) return snapshot();
      const next = Math.max(0, Math.min(999, Number(quantity) || 0));
      if (next === 0) items = items.filter((entry) => entry !== item);
      else item.qty = next;
      emit();
      return snapshot();
    },
    remove(id, variant = '') {
      items = items.filter((item) => !(item.id === String(id) && item.variant === String(variant)));
      emit();
      return snapshot();
    },
    clear() {
      items = [];
      emit();
      return snapshot();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }
  };

  return cart;
}

/**
 * Progressive enhancement for [data-cart-add] and [data-cart-remove]
 * buttons, plus [data-cart-count] badges. Site-specific cart pages can
 * import createCart and render the basket themselves.
 */
export function initCart() {
  const key = document.body?.getAttribute('data-cart-key');
  if (!key) return;
  const cart = createCart(key);
  window.SiteCarts = window.SiteCarts || {};
  window.SiteCarts[key] = cart;

  const updateBadges = () => {
    const value = String(cart.count());
    for (const badge of document.querySelectorAll('[data-cart-count]')) {
      badge.textContent = value;
    }
  };

  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const addButton = target.closest('[data-cart-add]');
    if (addButton) {
      if (addButton.tagName === 'BUTTON') event.preventDefault();
      const item = {
        id: addButton.getAttribute('data-cart-id') || '',
        name: addButton.getAttribute('data-cart-name') || '',
        price: Number(addButton.getAttribute('data-cart-price') || 0),
        variant: addButton.getAttribute('data-cart-variant') || '',
        image: addButton.getAttribute('data-cart-image') || ''
      };
      const quantity = Number(addButton.getAttribute('data-cart-qty') || 1);
      if (cart.add(item, quantity)) {
        toast(document.body.getAttribute('data-cart-added') || '');
      }
      return;
    }

    const removeButton = target.closest('[data-cart-remove]');
    if (removeButton) {
      if (removeButton.tagName === 'BUTTON' || (removeButton.getAttribute('href') || '').startsWith('#')) {
        event.preventDefault();
      }
      cart.remove(
        removeButton.getAttribute('data-cart-id') || removeButton.getAttribute('data-cart-remove') || '',
        removeButton.getAttribute('data-cart-variant') || ''
      );
      toast(document.body.getAttribute('data-cart-removed') || '');
    }
  });

  cart.subscribe(updateBadges);
  updateBadges();
}
