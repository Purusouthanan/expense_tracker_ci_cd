/* ==========================================================================
   Add / Edit Expense Modal (Accessible, Focus Restored, Inline Validation)
   ========================================================================== */

import { state } from '../state.js';
import { el, mount } from '../utils/dom.js';
import { getCurrencySymbol } from '../utils/format.js';
import { createIcon } from '../utils/icons.js';
import { validateExpenseField, validateExpenseForm } from '../utils/validate.js';

let initialized = false;
let editingId = null;
let onSubmitCallback = null;
let lastFocusedEl = null;

const getEls = () => ({
  overlay: document.getElementById('expense-modal-overlay'),
  title: document.getElementById('expense-modal-title'),
  desc: document.getElementById('expense-modal-desc'),
  closeBtn: document.getElementById('expense-modal-close'),
  cancelBtn: document.getElementById('expense-modal-cancel'),
  form: document.getElementById('expense-form'),
  submitBtn: document.getElementById('expense-submit-btn'),
  submitLabel: document.getElementById('expense-submit-label'),
  currencySymbol: document.getElementById('form-currency-symbol'),
  description: document.getElementById('expense-description'),
  amount: document.getElementById('expense-amount'),
  category: document.getElementById('expense-category'),
  date: document.getElementById('expense-date'),
  counter: document.getElementById('description-counter'),
});

function setFieldError(field, message) {
  const els = getEls();
  const inputMap = {
    description: els.description,
    amount: els.amount,
    category: els.category,
    expense_date: els.date,
  };
  const input = inputMap[field];
  const errEl = document.getElementById(`error-${field}`);
  if (errEl) errEl.textContent = message || '';
  if (input) {
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', `error-${field}`);
    } else {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    }
  }
}

function clearAllErrors() {
  for (const field of ['description', 'amount', 'category', 'expense_date']) {
    setFieldError(field, '');
  }
}

function updateCounter() {
  const els = getEls();
  const len = els.description.value.length;
  els.counter.textContent = `${len} / 255`;
}

function populateCategories() {
  const els = getEls();
  const current = els.category.value;
  mount(
    els.category,
    el('option', { attrs: { value: '' }, text: 'Select a category...' }),
    ...state.categories.map((cat) =>
      el('option', { attrs: { value: cat.name }, text: cat.name }),
    ),
  );
  if (current) els.category.value = current;
}

function validationContext() {
  return {
    allowedCategories: state.categories.map((c) => c.name),
    asOfDate: state.asOfDate,
  };
}

export function initExpenseModal({ onSubmit }) {
  if (initialized) return;
  initialized = true;
  onSubmitCallback = onSubmit;

  const els = getEls();
  if (!els.closeBtn.firstChild) {
    els.closeBtn.appendChild(createIcon('x', 18));
  }

  els.closeBtn.addEventListener('click', closeExpenseModal);
  els.cancelBtn.addEventListener('click', closeExpenseModal);
  els.overlay.addEventListener('click', (e) => {
    if (e.target === els.overlay) closeExpenseModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !els.overlay.hidden) {
      closeExpenseModal();
    }
  });

  els.description.addEventListener('input', () => {
    updateCounter();
    if (els.description.getAttribute('aria-invalid') === 'true') {
      setFieldError('description', validateExpenseField('description', els.description.value, validationContext()));
    }
  });

  for (const [field, input] of [
    ['description', els.description],
    ['amount', els.amount],
    ['category', els.category],
    ['expense_date', els.date],
  ]) {
    input.addEventListener('blur', () => {
      setFieldError(field, validateExpenseField(field, input.value, validationContext()));
    });
  }

  els.form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const payload = {
      description: els.description.value.trim(),
      amount: els.amount.value.trim(),
      category: els.category.value,
      expense_date: els.date.value,
    };

    const errors = validateExpenseForm(payload, validationContext());
    clearAllErrors();
    const errorEntries = Object.entries(errors);
    if (errorEntries.length > 0) {
      for (const [field, message] of errorEntries) {
        setFieldError(field, message);
      }
      const firstKey = errorEntries[0][0];
      const focusMap = {
        description: els.description,
        amount: els.amount,
        category: els.category,
        expense_date: els.date,
      };
      focusMap[firstKey]?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitCallback({ mode: editingId ? 'edit' : 'create', id: editingId, payload });
      closeExpenseModal();
    } catch (err) {
      if (Array.isArray(err?.details)) {
        for (const item of err.details) {
          if (item.field) setFieldError(item.field, item.message);
        }
      }
    } finally {
      setSubmitting(false);
    }
  });
}

function setSubmitting(isBusy) {
  const els = getEls();
  els.submitBtn.disabled = isBusy;
  els.cancelBtn.disabled = isBusy;
  if (isBusy) {
    els.submitLabel.textContent = editingId ? 'Saving changes...' : 'Saving...';
  } else {
    els.submitLabel.textContent = editingId ? 'Save Changes' : 'Save Expense';
  }
}

export function openExpenseModal(expense = null) {
  const els = getEls();
  lastFocusedEl = document.activeElement;
  editingId = expense ? expense.id : null;

  populateCategories();
  clearAllErrors();

  els.currencySymbol.textContent = getCurrencySymbol(state.currency);
  els.date.max = state.asOfDate;

  if (expense) {
    els.title.textContent = 'Edit Expense';
    els.desc.textContent = 'Update the details for this recorded transaction.';
    els.submitLabel.textContent = 'Save Changes';
    els.description.value = expense.description;
    els.amount.value = expense.amount;
    els.category.value = expense.category;
    els.date.value = expense.expense_date;
  } else {
    els.title.textContent = 'Add Expense';
    els.desc.textContent = 'Record a new personal transaction to track your spending.';
    els.submitLabel.textContent = 'Save Expense';
    els.form.reset();
    els.category.value = '';
    els.date.value = state.asOfDate;
  }

  updateCounter();
  els.overlay.hidden = false;
  requestAnimationFrame(() => els.description.focus());
}

export function closeExpenseModal() {
  const els = getEls();
  els.overlay.hidden = true;
  editingId = null;
  clearAllErrors();
  if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
    lastFocusedEl.focus();
    lastFocusedEl = null;
  }
}
