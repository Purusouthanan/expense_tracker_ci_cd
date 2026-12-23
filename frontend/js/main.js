/* ==========================================================================
   LedgerFlow Main Bootstrap, Hash Router & Event Orchestration
   ========================================================================== */

import {
  createExpense,
  deleteExpense,
  fetchCategories,
  fetchCategoryBreakdown,
  fetchDashboardSummary,
  fetchExpenses,
  fetchMonthlyTrends,
  updateExpense,
} from './api.js';
import { resetFilters, setCategories, state } from './state.js';
import { el, mount } from './utils/dom.js';
import { formatCurrency, formatDate, formatMonthYear } from './utils/format.js';
import { createIcon, hydrateIcons } from './utils/icons.js';
import { renderDashboard, renderDashboardError, renderDashboardLoading } from './components/dashboard.js';
import { initDeleteModal, openDeleteModal } from './components/deleteModal.js';
import { initDetailDrawer, openDetailDrawer } from './components/detailDrawer.js';
import { initExpenseModal, openExpenseModal } from './components/expenseModal.js';
import { renderExpensesView } from './components/expensesTable.js';
import { showToast } from './components/toast.js';

const dashboardSection = () => document.getElementById('view-dashboard');
const expensesSection = () => document.getElementById('view-expenses');

/* ---------- Sidebar & Shell Helpers ---------- */
function openSidebar() {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  const menuBtn = document.getElementById('sidebar-open-btn');
  sidebar.classList.add('is-open');
  backdrop.hidden = false;
  menuBtn.setAttribute('aria-expanded', 'true');
}

function closeSidebar() {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  const menuBtn = document.getElementById('sidebar-open-btn');
  sidebar.classList.remove('is-open');
  backdrop.hidden = true;
  menuBtn.setAttribute('aria-expanded', 'false');
}

function renderSidebarCategories() {
  const host = document.getElementById('sidebar-category-links');
  if (!host) return;
  mount(
    host,
    ...state.categories.map((cat) =>
      el(
        'button',
        {
          className: `sidebar-cat-btn${state.route === 'expenses' && state.filters.category === cat.name ? ' is-active' : ''}`,
          attrs: { type: 'button' },
          on: {
            click: () => navigateToCategory(cat.name),
          },
        },
        el('span', { className: 'sidebar-cat-btn__dot', style: { backgroundColor: cat.color } }),
        el('span', { className: 'sidebar-cat-btn__name', text: cat.name }),
      ),
    ),
  );
}

function updateShellSummary() {
  const badge = document.getElementById('nav-expense-count');
  const monthTotal = document.getElementById('sidebar-month-total');
  const metaLabel = document.getElementById('sidebar-meta-label');
  const dateText = document.getElementById('topbar-date-text');
  const currencyText = document.getElementById('topbar-currency-text');

  if (state.summary) {
    badge.textContent = String(state.summary.total_transaction_count);
    monthTotal.textContent = formatCurrency(state.summary.current_month_expenses, state.currency);
    metaLabel.textContent = `${formatMonthYear(state.asOfDate)} · ${state.currency}`;
    dateText.textContent = formatDate(state.asOfDate);
    currencyText.textContent = state.currency;
  }
}

function updateHeaderAndNav() {
  const title = document.getElementById('page-title');
  const subtitle = document.getElementById('page-subtitle');

  document.querySelectorAll('.nav-item').forEach((link) => {
    const active = link.dataset.route === state.route;
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  if (state.route === 'expenses') {
    title.textContent = 'Expenses';
    subtitle.textContent = 'Search, filter, and manage all recorded transactions';
    dashboardSection().hidden = true;
    expensesSection().hidden = false;
  } else {
    title.textContent = 'Dashboard';
    subtitle.textContent = 'Overview of your personal spending';
    dashboardSection().hidden = false;
    expensesSection().hidden = true;
  }

  renderSidebarCategories();
}

/* ---------- Navigation ---------- */
function navigate(route) {
  state.route = route;
  window.location.hash = route === 'expenses' ? '#/expenses' : '#/';
  updateHeaderAndNav();
  closeSidebar();
  if (route === 'expenses') loadExpenses();
  else loadDashboard();
}

function navigateToCategory(categoryName) {
  resetFilters();
  state.filters.category = categoryName;
  state.route = 'expenses';
  window.location.hash = '#/expenses';
  updateHeaderAndNav();
  closeSidebar();
  loadExpenses();
}

/* ---------- Data Loading ---------- */
const dashboardHandlers = {
  onToggleTrendMonths: async (months) => {
    if (state.trendMonths === months) return;
    state.trendMonths = months;
    try {
      state.trends = await fetchMonthlyTrends({ months });
      renderDashboard(dashboardSection(), dashboardHandlers);
    } catch {
      showToast('Failed to update monthly trends.', 'error');
    }
  },
  onToggleBreakdownPeriod: async (period) => {
    if (state.breakdownPeriod === period) return;
    state.breakdownPeriod = period;
    try {
      state.breakdown = await fetchCategoryBreakdown({ period });
      renderDashboard(dashboardSection(), dashboardHandlers);
    } catch {
      showToast('Failed to update category breakdown.', 'error');
    }
  },
  onSelectCategory: (category) => navigateToCategory(category),
  onViewAllExpenses: () => {
    resetFilters();
    navigate('expenses');
  },
  onAddExpense: () => openExpenseModal(null),
  onEditExpense: (row) => openExpenseModal(row),
  onDeleteExpense: (row) => openDeleteModal(row),
  onViewExpense: (row) => openDetailDrawer(row),
};

const expensesHandlers = {
  onFilterChange: (patch) => {
    Object.assign(state.filters, patch);
    renderSidebarCategories();
    loadExpenses();
  },
  onClearFilters: () => {
    resetFilters();
    renderSidebarCategories();
    loadExpenses();
  },
  onSortChange: (field) => {
    if (state.filters.sortBy === field) {
      state.filters.sortOrder = state.filters.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      state.filters.sortBy = field;
      state.filters.sortOrder = field === 'description' || field === 'category' ? 'asc' : 'desc';
    }
    state.filters.page = 1;
    loadExpenses();
  },
  onPageChange: (page) => {
    state.filters.page = page;
    loadExpenses();
  },
  onPageSizeChange: (pageSize) => {
    state.filters.pageSize = pageSize;
    state.filters.page = 1;
    loadExpenses();
  },
  onAddExpense: () => openExpenseModal(null),
  onEditExpense: (row) => openExpenseModal(row),
  onDeleteExpense: (row) => openDeleteModal(row),
  onViewExpense: (row) => openDetailDrawer(row),
  onRetry: () => loadExpenses(),
};

async function loadDashboard({ showSkeleton = false } = {}) {
  state.loading.dashboard = true;
  state.errors.dashboard = null;
  if (showSkeleton || !state.summary) {
    renderDashboardLoading(dashboardSection());
  }

  try {
    if (state.categories.length === 0) {
      const catRes = await fetchCategories();
      setCategories(catRes.items);
      renderSidebarCategories();
    }

    const [summary, breakdown, trends, recent] = await Promise.all([
      fetchDashboardSummary(),
      fetchCategoryBreakdown({ period: state.breakdownPeriod }),
      fetchMonthlyTrends({ months: state.trendMonths }),
      fetchExpenses({ page: 1, pageSize: 5, sortBy: 'expense_date', sortOrder: 'desc' }),
    ]);

    state.summary = summary;
    state.currency = summary.currency;
    state.asOfDate = summary.as_of_date;
    state.breakdown = breakdown;
    state.trends = trends;
    state.recentExpenses = recent.items;

    updateShellSummary();
    if (state.route === 'dashboard') {
      renderDashboard(dashboardSection(), dashboardHandlers);
    }
  } catch (err) {
    state.errors.dashboard = err?.message || 'Unable to load dashboard data. Please try again.';
    renderDashboardError(dashboardSection(), state.errors.dashboard, () => loadDashboard({ showSkeleton: true }));
  } finally {
    state.loading.dashboard = false;
  }
}

async function loadExpenses() {
  state.loading.expenses = true;
  state.errors.expenses = null;

  if (!state.expensesPage) {
    renderExpensesView(expensesSection(), expensesHandlers);
  }

  try {
    const data = await fetchExpenses({ ...state.filters });
    // Pagination boundary guard (e.g., deleted sole item on last page)
    if (data.total > 0 && data.items.length === 0 && state.filters.page > 1) {
      state.filters.page = Math.max(1, data.total_pages);
      const fallback = await fetchExpenses({ ...state.filters });
      state.expensesPage = fallback;
    } else {
      state.expensesPage = data;
    }
    state.currency = data.currency;
  } catch (err) {
    state.errors.expenses = err?.message || 'Could not load expenses. Please check your filters and try again.';
  } finally {
    state.loading.expenses = false;
    if (state.route === 'expenses') {
      renderExpensesView(expensesSection(), expensesHandlers);
    }
  }
}

async function refreshAllData() {
  const tasks = [loadDashboard()];
  if (state.route === 'expenses') {
    tasks.push(loadExpenses());
  }
  await Promise.all(tasks);
}

/* ---------- Mutations ---------- */
async function handleExpenseSubmit({ mode, id, payload }) {
  try {
    if (mode === 'edit' && id) {
      await updateExpense(id, payload);
      showToast('Expense updated successfully.', 'success');
    } else {
      await createExpense(payload);
      showToast('Expense added successfully.', 'success');
    }
    await refreshAllData();
  } catch (err) {
    showToast(err?.message || 'Could not save expense.', 'error');
    throw err;
  }
}

async function handleExpenseDelete(expense) {
  try {
    await deleteExpense(expense.id);
    showToast('Expense deleted.', 'success');
    await refreshAllData();
  } catch (err) {
    showToast(err?.message || 'Could not delete expense.', 'error');
  }
}

/* ---------- Init ---------- */
async function bootstrap() {
  // Static shell icons
  document.getElementById('brand-logo-slot').appendChild(createIcon('brand-mark', 18, 2));
  document.getElementById('sidebar-open-btn').appendChild(createIcon('menu', 18));
  document.getElementById('sidebar-close-btn').appendChild(createIcon('x', 18));
  hydrateIcons(document);

  // Sidebar & CTA listeners
  document.getElementById('sidebar-open-btn').addEventListener('click', openSidebar);
  document.getElementById('sidebar-close-btn').addEventListener('click', closeSidebar);
  document.getElementById('sidebar-backdrop').addEventListener('click', closeSidebar);
  document.getElementById('btn-add-expense').addEventListener('click', () => openExpenseModal(null));

  document.querySelectorAll('.nav-item').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      navigate(link.dataset.route);
    });
  });

  // Init modals & drawer
  initExpenseModal({ onSubmit: handleExpenseSubmit });
  initDeleteModal({ onConfirm: handleExpenseDelete });
  initDetailDrawer({
    onEdit: (row) => openExpenseModal(row),
    onDelete: (row) => openDeleteModal(row),
  });

  // Hash routing sync
  window.addEventListener('hashchange', () => {
    const next = window.location.hash.startsWith('#/expenses') ? 'expenses' : 'dashboard';
    if (next !== state.route) {
      state.route = next;
      updateHeaderAndNav();
      if (next === 'expenses') loadExpenses();
      else loadDashboard();
    }
  });

  // Fetch canonical categories once
  try {
    const catRes = await fetchCategories();
    setCategories(catRes.items);
  } catch (err) {
    showToast(err?.message || 'Unable to reach the backend API.', 'error', 6000);
  }

  // Determine initial route
  state.route = window.location.hash.startsWith('#/expenses') ? 'expenses' : 'dashboard';
  updateHeaderAndNav();

  // Always load dashboard summary for sidebar/header, plus expenses if starting on expenses
  await loadDashboard({ showSkeleton: true });
  if (state.route === 'expenses') {
    await loadExpenses();
  }
}

bootstrap();
