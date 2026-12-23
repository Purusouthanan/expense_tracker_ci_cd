/* ==========================================================================
   Expense Detail Slide-Over Drawer
   ========================================================================== */

import { getCategoryMeta, state } from '../state.js';
import { el, mount } from '../utils/dom.js';
import { formatCurrency, formatDate, formatTimestamp } from '../utils/format.js';
import { createIcon } from '../utils/icons.js';

let initialized = false;
let currentExpense = null;
let lastFocusedEl = null;
let handlers = {};

const getEls = () => ({
  overlay: document.getElementById('detail-drawer-overlay'),
  closeBtn: document.getElementById('detail-drawer-close'),
  body: document.getElementById('detail-drawer-body'),
  footer: document.getElementById('detail-drawer-footer'),
});

export function initDetailDrawer({ onEdit, onDelete }) {
  if (initialized) return;
  initialized = true;
  handlers = { onEdit, onDelete };

  const els = getEls();
  if (!els.closeBtn.firstChild) {
    els.closeBtn.appendChild(createIcon('x', 18));
  }

  els.closeBtn.addEventListener('click', closeDetailDrawer);
  els.overlay.addEventListener('click', (e) => {
    if (e.target === els.overlay) closeDetailDrawer();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !els.overlay.hidden) {
      closeDetailDrawer();
    }
  });
}

function metaRow(label, value, isMono = false) {
  return el(
    'div',
    { className: 'drawer__meta-row' },
    el('span', { className: 'drawer__meta-label', text: label }),
    el('span', { className: `drawer__meta-value${isMono ? ' mono' : ''}`, text: value }),
  );
}

export function openDetailDrawer(expense) {
  const els = getEls();
  lastFocusedEl = document.activeElement;
  currentExpense = expense;
  const meta = getCategoryMeta(expense.category);

  const badge = el(
    'span',
    {
      className: 'cat-badge',
      style: {
        backgroundColor: meta.bg_color,
        color: meta.text_color,
        borderColor: `${meta.color}28`,
        alignSelf: 'flex-start',
      },
    },
    el('span', { className: 'cat-badge__dot', style: { backgroundColor: meta.color } }),
    expense.category,
  );

  mount(
    els.body,
    el(
      'div',
      { className: 'drawer__hero' },
      badge,
      el('div', {
        className: 'drawer__amount tabular-nums',
        text: formatCurrency(expense.amount, state.currency),
      }),
      el('div', {
        className: 'card__subtitle',
        text: `Recorded for ${formatDate(expense.expense_date)}`,
      }),
    ),
    el(
      'div',
      { className: 'drawer__meta-list' },
      metaRow('Description', expense.description),
      metaRow('Category', expense.category),
      metaRow('Expense Date', formatDate(expense.expense_date)),
      metaRow('Expense ID', expense.id, true),
      metaRow('Created At', formatTimestamp(expense.created_at)),
      metaRow('Last Updated', formatTimestamp(expense.updated_at)),
    ),
  );

  mount(
    els.footer,
    el(
      'button',
      {
        className: 'btn btn--secondary',
        attrs: { type: 'button' },
        on: {
          click: () => {
            const target = currentExpense;
            closeDetailDrawer();
            handlers.onDelete?.(target);
          },
        },
      },
      createIcon('trash', 15),
      'Delete',
    ),
    el(
      'button',
      {
        className: 'btn btn--primary',
        attrs: { type: 'button' },
        on: {
          click: () => {
            const target = currentExpense;
            closeDetailDrawer();
            handlers.onEdit?.(target);
          },
        },
      },
      createIcon('pencil', 15),
      'Edit Expense',
    ),
  );

  els.overlay.hidden = false;
  requestAnimationFrame(() => els.closeBtn.focus());
}

export function closeDetailDrawer() {
  const els = getEls();
  els.overlay.hidden = true;
  currentExpense = null;
  if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
    lastFocusedEl.focus();
    lastFocusedEl = null;
  }
}
