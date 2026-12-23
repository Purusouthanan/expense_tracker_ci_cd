/* ==========================================================================
   Currency, Date, and Numeric Formatting Utilities
   ========================================================================== */

const CURRENCY_SYMBOLS = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  INR: '₹',
  CAD: 'CA$',
  AUD: 'A$',
};

export function getCurrencySymbol(currency = 'INR') {
  return CURRENCY_SYMBOLS[currency] || `${currency} `;
}

/**
 * Parses a fixed-decimal string (e.g. "42.50") into integer cents safely.
 */
export function toCents(value) {
  if (typeof value === 'number') {
    return Math.round(value * 100);
  }
  const str = String(value || '0').trim();
  if (!str) return 0;
  const negative = str.startsWith('-');
  const clean = negative ? str.slice(1) : str;
  const [whole = '0', frac = ''] = clean.split('.');
  const cents = (parseInt(whole, 10) || 0) * 100 + (parseInt((frac + '00').slice(0, 2), 10) || 0);
  return negative ? -cents : cents;
}

export function centsToFixedString(cents) {
  const negative = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  return `${negative ? '-' : ''}${whole}.${frac}`;
}

export function formatCurrency(value, currency = 'INR') {
  const numeric = toCents(value) / 100;
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numeric);
  } catch {
    return `${getCurrencySymbol(currency)}${numeric.toFixed(2)}`;
  }
}

export function formatCompactCurrency(value, currency = 'INR') {
  const numeric = toCents(value) / 100;
  const symbol = getCurrencySymbol(currency);
  if (numeric === 0) return `${symbol}0`;
  if (currency === 'INR' && numeric >= 100000) {
    const lakhs = numeric / 100000;
    return `${symbol}${lakhs >= 10 ? Math.round(lakhs) : lakhs.toFixed(1)}L`;
  }
  if (numeric >= 1000) {
    const k = numeric / 1000;
    return `${symbol}${k >= 10 ? Math.round(k) : k.toFixed(1)}k`;
  }
  return `${symbol}${Math.round(numeric)}`;
}

/**
 * Formats YYYY-MM-DD cleanly without local timezone shifting bugs.
 */
export function formatDate(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatMonthYear(isoDate) {
  if (!isoDate) return '';
  const [y, m] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, 1));
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatTimestamp(isoTimestamp) {
  if (!isoTimestamp) return '';
  const dt = new Date(isoTimestamp);
  if (Number.isNaN(dt.getTime())) return isoTimestamp;
  return dt.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatShortTimestamp(isoTimestamp) {
  if (!isoTimestamp) return '';
  const dt = new Date(isoTimestamp);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Calculates calendar date offsets safely using UTC date arithmetic.
 */
export function addDays(isoDate, deltaDays) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export function getMonthBounds(isoDate, monthOffset = 0) {
  const [y, m] = isoDate.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1 + monthOffset, 1));
  const last = new Date(Date.UTC(y, m + monthOffset, 0));
  return {
    start: first.toISOString().slice(0, 10),
    end: last.toISOString().slice(0, 10),
  };
}
