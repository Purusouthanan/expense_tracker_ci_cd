/* ==========================================================================
   Client-Side Form Validation (mirrors PRD.md Section 9.4.8 rules verbatim)
   ========================================================================== */

const AMOUNT_REGEX = /^\d+(\.\d{1,2})?$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MIN_DATE = '2000-01-01';
const MAX_AMOUNT_CENTS = 99999999999; // 999,999,999.99

export function validateExpenseField(field, value, context) {
  const { allowedCategories = [], asOfDate } = context;

  switch (field) {
    case 'description': {
      const trimmed = String(value ?? '').trim();
      if (!trimmed) return 'Description is required.';
      if (trimmed.length > 255) return 'Description cannot exceed 255 characters.';
      return '';
    }

    case 'amount': {
      const raw = String(value ?? '').trim();
      if (!raw) return 'Amount is required.';
      if (Number.isNaN(Number(raw)) || !Number.isFinite(Number(raw))) {
        return 'Enter a valid numeric amount.';
      }
      if (raw.startsWith('-')) return 'Amount must be greater than 0.00.';
      if (!AMOUNT_REGEX.test(raw)) return 'Amount may have at most 2 decimal places.';
      const [whole, frac = ''] = raw.split('.');
      const cents = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
      if (cents <= 0) return 'Amount must be greater than 0.00.';
      if (cents > MAX_AMOUNT_CENTS) return 'Amount cannot exceed 999,999,999.99.';
      return '';
    }

    case 'category': {
      const val = String(value ?? '').trim();
      if (!val) return 'Please select a category.';
      if (allowedCategories.length && !allowedCategories.includes(val)) {
        return 'Please select a valid category.';
      }
      return '';
    }

    case 'expense_date': {
      const raw = String(value ?? '').trim();
      if (!raw) return 'Date is required.';
      if (!DATE_REGEX.test(raw)) return 'Enter a valid date (YYYY-MM-DD).';
      if (raw < MIN_DATE) return `Date cannot be earlier than ${MIN_DATE}.`;
      if (asOfDate && raw > asOfDate) return 'Future dates are not allowed.';
      return '';
    }

    default:
      return '';
  }
}

export function validateExpenseForm(payload, context) {
  const errors = {};
  for (const field of ['description', 'amount', 'category', 'expense_date']) {
    const message = validateExpenseField(field, payload[field], context);
    if (message) errors[field] = message;
  }
  return errors;
}
