import { toast } from './toast.js';

/**
 * Browser-side validation and submission.
 *
 * - Empty endpoint: builds a tidy WhatsApp message from [data-wa-label]
 *   fields and opens wa.me, then shows a success state with a fallback link.
 * - Endpoint set: posts FormData there for a future form service.
 * - Honeypot and a minimum-time trap silently succeed.
 */
export function initForms() {
  for (const form of document.querySelectorAll('form[data-validate]')) {
    if (!(form instanceof HTMLFormElement)) continue;

    const root = form.closest('[data-form-root]') || form.parentElement;
    const success = root?.querySelector('[data-form-success]');
    const summary = form.querySelector('[data-form-error-summary]');
    const submitButton = form.querySelector('[type="submit"]');
    const honeypot = form.querySelector('[data-honeypot]');
    const errorRequired = form.getAttribute('data-error-required') || 'This field is required.';
    const errorEmail = form.getAttribute('data-error-email') || 'Check the email address.';
    const errorMinlength = form.getAttribute('data-error-minlength') || 'Please add more detail.';
    const errorConsent = form.getAttribute('data-error-consent') || errorRequired;
    const errorSend = form.getAttribute('data-error-send') || errorRequired;
    const errorSummary = form.getAttribute('data-error-summary') || errorRequired;
    const loadedAt = performance.now();
    let attempted = false;

    const errorNode = (name) => {
      for (const node of form.querySelectorAll('[data-error-for]')) {
        if (node.getAttribute('data-error-for') === name) return node;
      }
      return null;
    };

    const setFieldError = (field, message) => {
      field.setAttribute('aria-invalid', 'true');
      const node = errorNode(field.name);
      if (node) node.textContent = message;
    };

    const clearFieldError = (field) => {
      field.removeAttribute('aria-invalid');
      const node = errorNode(field.name);
      if (node) node.textContent = '';
    };

    const fieldMessage = (field) => {
      const value = field instanceof HTMLInputElement && field.type === 'checkbox' ? field.checked : field.value.trim();

      if (field.required && !value) {
        return field.type === 'checkbox' ? errorConsent : errorRequired;
      }
      if (field.type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value))) {
        return errorEmail;
      }
      const min = Number(field.getAttribute('data-minlength') || field.getAttribute('minlength') || 0);
      if (min > 0 && String(value).length > 0 && String(value).length < min) {
        return errorMinlength;
      }
      return '';
    };

    const validate = () => {
      let firstInvalid = null;
      let errors = 0;

      if (summary) {
        summary.hidden = true;
        summary.textContent = '';
      }

      for (const field of form.querySelectorAll('input, textarea, select')) {
        if (field.hasAttribute('data-honeypot') || field.type === 'hidden') continue;
        const message = fieldMessage(field);
        if (message) {
          errors += 1;
          setFieldError(field, message);
          if (!firstInvalid) firstInvalid = field;
        } else {
          clearFieldError(field);
        }
      }

      if (errors > 0) {
        if (summary) {
          summary.textContent = errorSummary;
          summary.hidden = false;
        }
        if (firstInvalid) {
          firstInvalid.focus();
          firstInvalid.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
        return false;
      }
      return true;
    };

    const buildWhatsAppUrl = () => {
      const base = form.getAttribute('data-wa-base') || '';
      if (!base) return '';
      const intro = form.getAttribute('data-wa-intro') || '';
      const lines = [];

      for (const field of form.querySelectorAll('[data-wa-label]')) {
        const value = field.value.trim();
        if (value !== '') lines.push(`${field.getAttribute('data-wa-label')}: ${value}`);
      }

      const parts = [];
      if (intro) parts.push(intro);
      if (intro && lines.length > 0) parts.push('');
      parts.push(...lines);
      const separator = base.includes('?') ? '&' : '?';
      return `${base}${separator}text=${encodeURIComponent(parts.join('\n'))}`;
    };

    const showSuccess = (whatsappUrl) => {
      if (!(success instanceof HTMLElement)) return;
      const fallback = success.querySelector('[data-wa-fallback]');
      if (fallback instanceof HTMLAnchorElement) {
        if (whatsappUrl) {
          fallback.href = whatsappUrl;
          fallback.hidden = false;
        } else {
          fallback.hidden = true;
        }
      }
      form.hidden = true;
      success.hidden = false;
      success.focus({ preventScroll: true });
      success.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };

    for (const field of form.querySelectorAll('input, textarea, select')) {
      field.addEventListener('input', () => {
        if (attempted && !fieldMessage(field)) clearFieldError(field);
      });
      field.addEventListener('blur', () => {
        if (!attempted) return;
        const message = fieldMessage(field);
        if (message) setFieldError(field, message);
        else clearFieldError(field);
      });
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      attempted = true;

      if (honeypot instanceof HTMLInputElement && honeypot.value.trim() !== '') {
        showSuccess('');
        return;
      }

      const minSeconds = Number(form.getAttribute('data-min-seconds') || 0);
      if (minSeconds > 0 && performance.now() - loadedAt < minSeconds * 1000) {
        showSuccess('');
        return;
      }

      if (!validate()) return;

      const endpoint = (form.getAttribute('data-endpoint') || '').trim();
      const url = buildWhatsAppUrl();

      if (endpoint === '') {
        if (url) window.open(url, '_blank', 'noopener');
        showSuccess(url);
        return;
      }

      if (submitButton instanceof HTMLButtonElement) submitButton.disabled = true;
      form.setAttribute('aria-busy', 'true');

      fetch(endpoint, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' }
      })
        .then((response) => {
          if (!response.ok) throw new Error('Request failed');
          showSuccess('');
          toast(form.getAttribute('data-success-target') || '');
        })
        .catch(() => {
          if (summary) {
            summary.textContent = errorSend;
            summary.hidden = false;
            summary.focus?.();
          }
        })
        .finally(() => {
          if (submitButton instanceof HTMLButtonElement) submitButton.disabled = false;
          form.removeAttribute('aria-busy');
        });
    });
  }
}
