/* ==========================================================================
   Lightweight Centralized UI State Store
   ========================================================================== */

const DEFAULT_FILTERS = {
  search: '',
  category: '',
  startDate: '',
  endDate: '',
  preset: 'all',
  sortBy: 'expense_date',
  sortOrder: 'desc',
  page: 1,
  pageSize: 10,
};

export const state = {
  route: 'dashboard', // 'dashboard' | 'expenses'
  categories: [],
  categoryMap: {},
  currency: 'INR',
  asOfDate: '2026-12-23',

  // Dashboard toggles
  trendMonths: 6, // 6 | 12
  breakdownPeriod: 'current_month', // 'current_month' | 'all_time'

  // Expenses view filters & pagination
  filters: { ...DEFAULT_FILTERS },

  // Cached latest responses for quick summary / drawer access
  summary: null,
  breakdown: null,
  trends: null,
  recentExpenses: [],
  expensesPage: null,

  // Active UI states
  loading: {
    dashboard: false,
    expenses: false,
  },
  errors: {
    dashboard: null,
    expenses: null,
  },
};

export function resetFilters() {
  state.filters = { ...DEFAULT_FILTERS };
}

export function hasActiveFilters() {
  const f = state.filters;
  return Boolean(f.search.trim() || f.category || f.startDate || f.endDate);
}

export function setCategories(items) {
  state.categories = items;
  state.categoryMap = Object.fromEntries(items.map((item) => [item.name, item]));
}

export function getCategoryMeta(name) {
  return (
    state.categoryMap[name] || {
      name,
      icon: 'tag',
      color: '#475569',
      bg_color: '#f1f5f9',
      text_color: '#334155',
    }
  );
}
