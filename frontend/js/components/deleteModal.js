/* ==========================================================================
   Delete Confirmation Modal
   ========================================================================== */

import { state } from '../state.js';
import { el, mount } from '../utils/dom.js';
import { formatCurrency, formatDate } from '../utils/format.js';
import { createIcon } from '../utils/icons.js';

let initialized = false;
let targetExpense = null;
let onConfirmCallback = null;
let lastFocusedEl = null;

const getEls = () => ({
  overlay: document.getElementById('delete-modal-overlay'),
  iconSlot: document.getElementById('delete-icon-slot'),
  preview: document.getElementById('delete-preview'),
  cancelBtn: document.getElementById('delete-cancel-btn'),
  confirmBtn: document.getElementById('delete-confirm-btn'),
  confirmLabel: document.getElementById('delete-confirm-label'),
});

export function initDeleteModal({ onConfirm }) {
  if (initialized) return;
  initialized = true;
  onConfirmCallback = onConfirm;

  const els = getEls();
  if (!els.iconSlot.firstChild) {
    els.iconSlot.appendChild(createIcon('alert-triangle', 20));
  }

  els.cancelBtn.addEventListener('click', closeDeleteModal);
  els.overlay.addEventListener('click', (e) => {
    if (e.target === els.overlay) closeDeleteModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !els.overlay.hidden) {
      closeDeleteModal();
    }
  });

  els.confirmBtn.addEventListener('click', async () => {
    if (!targetExpense) return;
    els.confirmBtn.disabled = true;
    els.cancelBtn.disabled = true;
    els.confirmLabel.textContent = 'Deleting...';
    try {
      await onConfirmCallback(targetExpense);
      closeDeleteModal();
    } finally {
      els.confirmBtn.disabled = false;
      els.cancelBtn.disabled = false;
      els.confirmLabel.textContent = 'Delete Expense';
    }
  });
}

export function openDeleteModal(expense) {
  const els = getEls();
  lastFocusedEl = document.activeElement;
  targetExpense = expense;

  mount(
    els.preview,
    el(
      'div',
      {},
      el('div', { className: 'delete-preview__desc', text: expense.description }),
      el('div', {
        className: 'delete-preview__meta',
        text: `${expense.category} · ${formatDate(expense.expense_date)}`,
      }),
    ),
    el('div', {
      className: 'delete-preview__amount tabular-nums',
      text: formatCurrency(expense.amount, state.currency),
    }),
  );

  els.overlay.hidden = false;
  requestAnimationFrame(() => els.cancelBtn.focus());
}

export function closeDeleteModal() {
  const els = getEls();
  els.overlay.hidden = true;
  targetExpense = null;
  if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
    lastFocusedEl.focus();
    lastFocusedEl = null;
  }
}
