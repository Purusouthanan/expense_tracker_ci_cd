/* ==========================================================================
   Accessible Toast Notification System
   ========================================================================== */

import { el } from '../utils/dom.js';
import { createIcon } from '../utils/icons.js';

const ICON_MAP = {
  success: 'check-circle',
  error: 'alert-circle',
  info: 'alert-circle',
};

export function showToast(message, variant = 'success', duration = 3800) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const closeBtn = el(
    'button',
    {
      className: 'toast__close',
      attrs: { type: 'button', 'aria-label': 'Dismiss notification' },
      on: { click: remove },
    },
    createIcon('x', 14),
  );

  const toast = el(
    'div',
    {
      className: `toast toast--${variant}`,
      attrs: { role: 'status' },
    },
    el('span', { className: 'toast__icon' }, createIcon(ICON_MAP[variant] || 'check-circle', 16)),
    el('span', { className: 'toast__msg', text: message }),
    closeBtn,
  );

  let timer = null;

  function remove() {
    if (timer) clearTimeout(timer);
    toast.remove();
  }

  container.appendChild(toast);
  if (duration > 0) {
    timer = setTimeout(remove, duration);
  }
}
