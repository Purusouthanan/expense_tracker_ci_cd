/* ==========================================================================
   Expenses View Component
   Filter toolbar, active chips, sortable table, mobile cards, pagination
   ========================================================================== */

import { hasActiveFilters, state } from '../state.js';
import { el, mount } from '../utils/dom.js';
import {
  addDays,
  formatCurrency,
  formatDate,
  formatShortTimestamp,
  getMonthBounds,
} from '../utils/format.js';
import { createIcon } from '../utils/icons.js';
import { renderCategoryBadge, renderCategoryIconChip } from './dashboard.js';

let searchDebounceTimer = null;

const PRESETS = [
  { key: 'all', label: 'All Time' },
  { key: 'today', label: 'Today' },
  { key: '7d', label: 'Last 7 Days' },
  { key: 'this_month', label: 'This Month' },
  { key: 'last_month', label: 'Last Month' },
];

export function computePresetDates(presetKey, asOfDate) {
  switch (presetKey) {
    case 'today':
      return { startDate: asOfDate, endDate: asOfDate };
    case '7d':
      return { startDate: addDays(asOfDate, -6), endDate: asOfDate };
    case 'this_month': {
      const { start } = getMonthBounds(asOfDate, 0);
      return { startDate: start, endDate: asOfDate };
    }
    case 'last_month': {
      const { start, end } = getMonthBounds(asOfDate, -1);
      return { startDate: start, endDate: end };
    }
    default:
      return { startDate: '', endDate: '' };
  }
}

export function renderExpensesView(container, handlers) {
  const {
    onFilterChange,
    onClearFilters,
    onSortChange,
    onPageChange,
    onPageSizeChange,
    onAddExpense,
    onEditExpense,
    onDeleteExpense,
    onViewExpense,
    onRetry,
  } = handlers;

  const f = state.filters;
  const currency = state.currency;
  const pageData = state.expensesPage;
  const activeSearchEl = document.activeElement?.id === 'filter-search';
  const caretPos = activeSearchEl ? document.activeElement.selectionStart : null;

  /* 1. Filter Toolbar Card */
  const searchInput = el('input', {
    className: 'form-input search-box__input',
    attrs: {
      id: 'filter-search',
      type: 'search',
      placeholder: 'Search description...',
      value: f.search,
      maxlength: '100',
      'aria-label': 'Search expenses by description',
    },
    on: {
      input: (e) => {
        const value = e.target.value;
        state.filters.search = value;
        if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(() => {
          onFilterChange({ search: value, page: 1 });
        }, 300);
      },
    },
  });

  const searchBox = el(
    'div',
    { className: 'search-box' },
    el('span', { className: 'search-box__icon' }, createIcon('search', 15)),
    searchInput,
    f.search
      ? el(
          'button',
          {
            className: 'icon-btn search-box__clear',
            attrs: { type: 'button', 'aria-label': 'Clear search' },
            on: {
              click: () => {
                if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
                onFilterChange({ search: '', page: 1 });
              },
            },
          },
          createIcon('x', 13),
        )
      : null,
  );

  const categorySelect = el(
    'select',
    {
      className: 'form-select',
      attrs: { id: 'filter-category', 'aria-label': 'Filter by category' },
      on: {
        change: (e) => onFilterChange({ category: e.target.value, page: 1 }),
      },
    },
    el('option', { attrs: { value: '' }, text: 'All Categories' }),
    ...state.categories.map((cat) =>
      el('option', {
        attrs: { value: cat.name, selected: f.category === cat.name },
        text: cat.name,
      }),
    ),
  );

  const startInput = el('input', {
    className: 'form-input tabular-nums',
    attrs: {
      id: 'filter-start-date',
      type: 'date',
      value: f.startDate,
      max: state.asOfDate,
      'aria-label': 'Start date',
    },
    on: {
      change: (e) => onFilterChange({ startDate: e.target.value, preset: 'custom', page: 1 }),
    },
  });

  const endInput = el('input', {
    className: 'form-input tabular-nums',
    attrs: {
      id: 'filter-end-date',
      type: 'date',
      value: f.endDate,
      max: state.asOfDate,
      'aria-label': 'End date',
    },
    on: {
      change: (e) => onFilterChange({ endDate: e.target.value, preset: 'custom', page: 1 }),
    },
  });

  const presetChips = el(
    'div',
    { className: 'preset-chips', attrs: { role: 'group', 'aria-label': 'Date range presets' } },
    ...PRESETS.map((p) =>
      el('button', {
        className: `preset-chip${f.preset === p.key ? ' is-active' : ''}`,
        attrs: { type: 'button', 'aria-pressed': String(f.preset === p.key) },
        text: p.label,
        on: {
          click: () => {
            const dates = computePresetDates(p.key, state.asOfDate);
            onFilterChange({ ...dates, preset: p.key, page: 1 });
          },
        },
      }),
    ),
  );

  const filterCard = el(
    'div',
    { className: 'filter-card' },
    el(
      'div',
      { className: 'filter-grid' },
      el('div', { className: 'filter-field' }, el('label', { className: 'filter-label', attrs: { for: 'filter-search' }, text: 'Search' }), searchBox),
      el('div', { className: 'filter-field' }, el('label', { className: 'filter-label', attrs: { for: 'filter-category' }, text: 'Category' }), categorySelect),
      el('div', { className: 'filter-field' }, el('label', { className: 'filter-label', attrs: { for: 'filter-start-date' }, text: 'From Date' }), startInput),
      el('div', { className: 'filter-field' }, el('label', { className: 'filter-label', attrs: { for: 'filter-end-date' }, text: 'To Date' }), endInput),
    ),
    el(
      'div',
      { className: 'filter-presets-row' },
      presetChips,
      hasActiveFilters()
        ? el(
            'button',
            { className: 'btn btn--ghost btn--sm', attrs: { type: 'button' }, on: { click: onClearFilters } },
            createIcon('x', 13),
            'Clear Filters',
          )
        : null,
    ),
  );

  /* 2. Table Card */
  let tableCardContent;

  if (state.errors.expenses) {
    tableCardContent = el(
      'div',
      { className: 'card__body' },
      el(
        'div',
        { className: 'alert-banner', attrs: { role: 'alert' } },
        el('div', { className: 'alert-banner__left' }, createIcon('alert-circle', 18), el('span', { text: state.errors.expenses })),
        el('button', { className: 'btn btn--secondary btn--sm', attrs: { type: 'button' }, on: { click: onRetry } }, createIcon('refresh', 14), 'Retry'),
      ),
    );
  } else if (state.loading.expenses && !pageData) {
    tableCardContent = el(
      'div',
      { className: 'card__body' },
      el('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } }, ...Array.from({ length: 6 }, () => el('div', { className: 'skeleton skeleton--row' }))),
    );
  } else if (pageData && pageData.total === 0) {
    const filtered = hasActiveFilters();
    tableCardContent = el(
      'div',
      { className: 'state-panel' },
      el('div', { className: 'state-panel__icon' }, createIcon(filtered ? 'filter' : 'receipt', 22)),
      el('div', { className: 'state-panel__title', text: filtered ? 'No expenses match your filters' : 'No expenses recorded yet' }),
      el('p', {
        className: 'state-panel__desc',
        text: filtered
          ? 'Try adjusting your search query, category, or date range to see matching transactions.'
          : 'Add your first expense to begin tracking spending history.',
      }),
      filtered
        ? el('button', { className: 'btn btn--secondary', attrs: { type: 'button' }, on: { click: onClearFilters } }, 'Clear Filters')
        : el('button', { className: 'btn btn--primary', attrs: { type: 'button' }, on: { click: onAddExpense } }, createIcon('plus', 15), 'Add Expense'),
    );
  } else if (pageData) {
    /* Summary Bar & Active Chips */
    const activeChips = [];
    if (f.search.trim()) {
      activeChips.push(chip(`Search: "${f.search.trim()}"`, () => onFilterChange({ search: '', page: 1 })));
    }
    if (f.category) {
      activeChips.push(chip(`Category: ${f.category}`, () => onFilterChange({ category: '', page: 1 })));
    }
    if (f.startDate || f.endDate) {
      const label = f.startDate && f.endDate
        ? `${formatDate(f.startDate)} – ${formatDate(f.endDate)}`
        : f.startDate
          ? `From ${formatDate(f.startDate)}`
          : `Until ${formatDate(f.endDate)}`;
      activeChips.push(chip(label, () => onFilterChange({ startDate: '', endDate: '', preset: 'all', page: 1 })));
    }

    const summaryBar = el(
      'div',
      { className: 'filter-summary-bar' },
      el(
        'div',
        { className: 'filter-summary-stats tabular-nums' },
        'Showing ',
        el('strong', { text: `${pageData.total}` }),
        pageData.total === 1 ? ' expense' : ' expenses',
        ' · Total: ',
        el('strong', { text: formatCurrency(pageData.total_amount, currency) }),
      ),
      activeChips.length ? el('div', { className: 'active-chips' }, ...activeChips) : null,
    );

    /* Desktop / Tablet Sortable Table */
    const sortHeader = (label, field, extraClass = '') => {
      const isActive = f.sortBy === field;
      const ariaSort = isActive ? (f.sortOrder === 'asc' ? 'ascending' : 'descending') : 'none';
      const iconName = !isActive ? 'arrow-up-down' : f.sortOrder === 'asc' ? 'arrow-up' : 'arrow-down';
      return el(
        'th',
        { className: extraClass, attrs: { 'aria-sort': ariaSort } },
        el(
          'button',
          {
            className: `sort-btn${isActive ? ' is-active' : ''}`,
            attrs: { type: 'button' },
            on: { click: () => onSortChange(field) },
          },
          label,
          createIcon(iconName, 13),
        ),
      );
    };

    const table = el(
      'div',
      { className: 'table-scroll table-scroll--expenses' },
      el(
        'table',
        { className: 'data-table' },
        el(
          'thead',
          {},
          el(
            'tr',
            {},
            sortHeader('Date', 'expense_date'),
            sortHeader('Description', 'description'),
            sortHeader('Category', 'category'),
            sortHeader('Amount', 'amount', 'col-amount'),
            sortHeader('Created', 'created_at', 'col-created'),
            el('th', { className: 'col-actions', text: 'Actions' }),
          ),
        ),
        el(
          'tbody',
          {},
          ...pageData.items.map((row) =>
            el(
              'tr',
              {},
              el('td', { className: 'date-cell tabular-nums', text: formatDate(row.expense_date) }),
              el(
                'td',
                {},
                el(
                  'div',
                  { className: 'tx-desc-cell' },
                  renderCategoryIconChip(row.category),
                  el('button', {
                    className: 'tx-desc-btn',
                    attrs: { type: 'button', title: row.description },
                    text: row.description,
                    on: { click: () => onViewExpense(row) },
                  }),
                ),
              ),
              el('td', {}, renderCategoryBadge(row.category)),
              el('td', { className: 'col-amount tabular-nums', text: formatCurrency(row.amount, currency) }),
              el('td', { className: 'created-cell col-created tabular-nums', text: formatShortTimestamp(row.created_at) }),
              el(
                'td',
                { className: 'col-actions' },
                el(
                  'div',
                  { className: 'row-actions' },
                  el('button', { className: 'icon-btn', attrs: { type: 'button', 'aria-label': `View ${row.description}`, title: 'View details' }, on: { click: () => onViewExpense(row) } }, createIcon('eye', 15)),
                  el('button', { className: 'icon-btn', attrs: { type: 'button', 'aria-label': `Edit ${row.description}`, title: 'Edit' }, on: { click: () => onEditExpense(row) } }, createIcon('pencil', 15)),
                  el('button', { className: 'icon-btn icon-btn--danger', attrs: { type: 'button', 'aria-label': `Delete ${row.description}`, title: 'Delete' }, on: { click: () => onDeleteExpense(row) } }, createIcon('trash', 15)),
                ),
              ),
            ),
          ),
        ),
      ),
    );

    /* Mobile Stacked Cards */
    const mobileList = el(
      'div',
      { className: 'mobile-tx-list' },
      ...pageData.items.map((row) =>
        el(
          'article',
          { className: 'mobile-tx-card' },
          el(
            'div',
            { className: 'mobile-tx-card__top' },
            renderCategoryIconChip(row.category),
            el(
              'div',
              { className: 'mobile-tx-card__main' },
              el('div', { className: 'mobile-tx-card__desc', text: row.description }),
              el('div', { className: 'mobile-tx-card__date tabular-nums', text: formatDate(row.expense_date) }),
            ),
            el('div', { className: 'mobile-tx-card__amount tabular-nums', text: formatCurrency(row.amount, currency) }),
          ),
          el(
            'div',
            { className: 'mobile-tx-card__bottom' },
            renderCategoryBadge(row.category),
            el(
              'div',
              { className: 'row-actions' },
              el('button', { className: 'icon-btn', attrs: { type: 'button', 'aria-label': `View ${row.description}` }, on: { click: () => onViewExpense(row) } }, createIcon('eye', 15)),
              el('button', { className: 'icon-btn', attrs: { type: 'button', 'aria-label': `Edit ${row.description}` }, on: { click: () => onEditExpense(row) } }, createIcon('pencil', 15)),
              el('button', { className: 'icon-btn icon-btn--danger', attrs: { type: 'button', 'aria-label': `Delete ${row.description}` }, on: { click: () => onDeleteExpense(row) } }, createIcon('trash', 15)),
            ),
          ),
        ),
      ),
    );

    /* Pagination Bar */
    const startItem = (pageData.page - 1) * pageData.page_size + 1;
    const endItem = Math.min(pageData.total, pageData.page * pageData.page_size);

    const paginationBar = el(
      'div',
      { className: 'pagination-bar' },
      el('div', { className: 'tabular-nums', text: `Showing ${startItem}–${endItem} of ${pageData.total}` }),
      el(
        'div',
        { className: 'pagination-controls' },
        el(
          'div',
          { className: 'page-size-wrap' },
          el('label', { attrs: { for: 'page-size-select' }, text: 'Rows:' }),
          el(
            'select',
            {
              className: 'page-size-select',
              attrs: { id: 'page-size-select' },
              on: { change: (e) => onPageSizeChange(Number(e.target.value)) },
            },
            ...[10, 20, 50].map((size) =>
              el('option', {
                attrs: { value: String(size), selected: f.pageSize === size },
                text: String(size),
              }),
            ),
          ),
        ),
        el(
          'button',
          {
            className: 'btn btn--secondary btn--sm',
            attrs: { type: 'button', disabled: pageData.page <= 1, 'aria-label': 'Previous page' },
            on: { click: () => onPageChange(pageData.page - 1) },
          },
          createIcon('chevron-left', 14),
        ),
        el('span', { className: 'page-indicator tabular-nums', text: `Page ${pageData.page} of ${Math.max(1, pageData.total_pages)}` }),
        el(
          'button',
          {
            className: 'btn btn--secondary btn--sm',
            attrs: { type: 'button', disabled: pageData.page >= pageData.total_pages, 'aria-label': 'Next page' },
            on: { click: () => onPageChange(pageData.page + 1) },
          },
          createIcon('chevron-right', 14),
        ),
      ),
    );

    tableCardContent = el('div', {}, summaryBar, table, mobileList, paginationBar);
  }

  const tableCard = el('article', { className: 'card' }, tableCardContent);
  mount(container, filterCard, tableCard);

  if (activeSearchEl) {
    searchInput.focus();
    if (caretPos !== null) {
      searchInput.setSelectionRange(caretPos, caretPos);
    }
  }
}

function chip(label, onRemove) {
  return el(
    'span',
    { className: 'active-chip' },
    label,
    el(
      'button',
      {
        className: 'active-chip__remove',
        attrs: { type: 'button', 'aria-label': `Remove filter ${label}` },
        on: { click: onRemove },
      },
      createIcon('x', 11),
    ),
  );
}
