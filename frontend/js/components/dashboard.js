/* ==========================================================================
   Dashboard View Component
   KPI cards, Monthly Trends, Category Breakdown, Recent Transactions
   ========================================================================== */

import { getCategoryMeta, state } from '../state.js';
import { el, mount } from '../utils/dom.js';
import { formatCurrency, formatDate, formatMonthYear, toCents } from '../utils/format.js';
import { createIcon } from '../utils/icons.js';
import { renderCategoryDonutChart, renderMonthlyBarChart } from './charts.js';

let cleanupBarChart = null;
let donutController = null;

function destroyCharts() {
  if (cleanupBarChart) {
    cleanupBarChart();
    cleanupBarChart = null;
  }
  if (donutController) {
    donutController.destroy();
    donutController = null;
  }
}

export function renderCategoryBadge(categoryName) {
  const meta = getCategoryMeta(categoryName);
  return el(
    'span',
    {
      className: 'cat-badge',
      style: {
        backgroundColor: meta.bg_color,
        color: meta.text_color,
        borderColor: `${meta.color}26`,
      },
    },
    el('span', { className: 'cat-badge__dot', style: { backgroundColor: meta.color } }),
    categoryName,
  );
}

export function renderCategoryIconChip(categoryName) {
  const meta = getCategoryMeta(categoryName);
  return el(
    'span',
    {
      className: 'cat-icon-chip',
      style: { backgroundColor: meta.bg_color, color: meta.color },
    },
    createIcon(meta.icon, 16),
  );
}

function buildDeltaPill(currentStr, previousStr) {
  const cur = toCents(currentStr);
  const prev = toCents(previousStr);
  if (prev <= 0 && cur <= 0) return el('span', { className: 'delta-pill delta-pill--neutral', text: 'No prior spend' });
  if (prev <= 0) return el('span', { className: 'delta-pill delta-pill--neutral', text: 'New this month' });

  const pct = ((cur - prev) / prev) * 100;
  const rounded = Math.abs(pct).toFixed(1);
  if (Math.abs(pct) < 0.05) {
    return el('span', { className: 'delta-pill delta-pill--neutral', text: '0.0% vs last mo' });
  }
  const isUp = pct > 0;
  return el(
    'span',
    {
      className: `delta-pill ${isUp ? 'delta-pill--up' : 'delta-pill--down'}`,
      attrs: { title: 'Compared to previous calendar month' },
    },
    createIcon(isUp ? 'trending-up' : 'trending-down', 12),
    `${isUp ? '+' : '-'}${rounded}%`,
  );
}

export function renderDashboardLoading(container) {
  destroyCharts();
  const kpiSkeletons = Array.from({ length: 4 }, () =>
    el(
      'div',
      { className: 'kpi-card' },
      el('div', { className: 'skeleton skeleton--text-sm' }),
      el('div', { className: 'skeleton skeleton--kpi' }),
      el('div', { className: 'skeleton skeleton--text-md' }),
    ),
  );

  mount(
    container,
    el('div', { className: 'kpi-grid' }, ...kpiSkeletons),
    el(
      'div',
      { className: 'analytics-grid' },
      el('div', { className: 'card' }, el('div', { className: 'card__body' }, el('div', { className: 'skeleton skeleton--chart' }))),
      el('div', { className: 'card' }, el('div', { className: 'card__body' }, el('div', { className: 'skeleton skeleton--chart' }))),
    ),
    el(
      'div',
      { className: 'card' },
      el(
        'div',
        { className: 'card__body' },
        el('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } }, ...Array.from({ length: 4 }, () => el('div', { className: 'skeleton skeleton--row' }))),
      ),
    ),
  );
}

export function renderDashboardError(container, message, onRetry) {
  destroyCharts();
  mount(
    container,
    el(
      'div',
      { className: 'alert-banner', attrs: { role: 'alert' } },
      el('div', { className: 'alert-banner__left' }, createIcon('alert-circle', 18), el('span', { text: message })),
      el('button', { className: 'btn btn--secondary btn--sm', attrs: { type: 'button' }, on: { click: onRetry } }, createIcon('refresh', 14), 'Retry'),
    ),
  );
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function renderDashboard(container, handlers) {
  destroyCharts();

  const {
    onToggleTrendMonths,
    onToggleBreakdownPeriod,
    onSelectCategory,
    onViewAllExpenses,
    onAddExpense,
    onEditExpense,
    onDeleteExpense,
    onViewExpense,
  } = handlers;

  const summary = state.summary;
  const breakdown = state.breakdown;
  const trends = state.trends;
  const recent = state.recentExpenses || [];
  const currency = state.currency;

  if (!summary || !breakdown || !trends) {
    renderDashboardLoading(container);
    return;
  }

  /* 0. Welcome & Spending Pulse Banner */
  const topCategory = breakdown.items[0] || null;
  const avgCents =
    summary.total_transaction_count > 0
      ? Math.round(toCents(summary.total_expenses) / summary.total_transaction_count)
      : 0;

  const pulseBanner = el(
    'section',
    { className: 'pulse-banner', attrs: { 'aria-label': 'Spending overview summary' } },
    el(
      'div',
      { className: 'pulse-banner__main' },
      el('span', { className: 'pulse-banner__eyebrow', text: `LedgerFlow · ${formatMonthYear(summary.as_of_date)}` }),
      el('h2', { className: 'pulse-banner__title', text: `${getGreeting()}, welcome back` }),
      el('p', {
        className: 'pulse-banner__subtitle',
        text: summary.total_transaction_count > 0
          ? `Tracking ${summary.total_transaction_count} transactions in ${currency} with exact precision.`
          : 'Your personal finance space is ready. Record your first expense to get insights.',
      }),
    ),
    el(
      'div',
      { className: 'pulse-banner__metrics' },
      el(
        'div',
        { className: 'pulse-chip' },
        el('span', { className: 'pulse-chip__label', text: 'Avg. Expense' }),
        el('span', { className: 'pulse-chip__value tabular-nums', text: formatCurrency(avgCents / 100, currency) }),
      ),
      el(
        'div',
        { className: 'pulse-chip' },
        el('span', { className: 'pulse-chip__label', text: 'Top Category' }),
        el('span', {
          className: 'pulse-chip__value',
          text: topCategory ? `${topCategory.category} (${topCategory.percentage.toFixed(0)}%)` : 'No data yet',
        }),
      ),
    ),
  );

  /* 1. KPI Summary Row */
  const kpiRow = el(
    'div',
    { className: 'kpi-grid' },
    el(
      'article',
      { className: 'kpi-card' },
      el(
        'div',
        { className: 'kpi-card__top' },
        el('span', { className: 'kpi-card__label', text: 'Total Expenses' }),
        el('span', { className: 'kpi-card__icon kpi-card__icon--navy' }, createIcon('wallet', 16)),
      ),
      el('div', { className: 'kpi-card__value tabular-nums', text: formatCurrency(summary.total_expenses, currency) }),
      el('div', { className: 'kpi-card__footer' }, el('span', { text: 'All recorded time' }), el('span', { className: 'delta-pill delta-pill--neutral', text: currency })),
    ),
    el(
      'article',
      { className: 'kpi-card kpi-card--featured' },
      el(
        'div',
        { className: 'kpi-card__top' },
        el('span', { className: 'kpi-card__label', text: 'This Month' }),
        el('span', { className: 'kpi-card__icon kpi-card__icon--emerald' }, createIcon('calendar', 16)),
      ),
      el('div', { className: 'kpi-card__value tabular-nums', text: formatCurrency(summary.current_month_expenses, currency) }),
      el(
        'div',
        { className: 'kpi-card__footer' },
        el('span', { text: formatMonthYear(summary.as_of_date) }),
        buildDeltaPill(summary.current_month_expenses, summary.previous_month_expenses),
      ),
    ),
    el(
      'article',
      { className: 'kpi-card' },
      el(
        'div',
        { className: 'kpi-card__top' },
        el('span', { className: 'kpi-card__label', text: "Today's Expenses" }),
        el('span', { className: 'kpi-card__icon kpi-card__icon--teal' }, createIcon('clock', 16)),
      ),
      el('div', { className: 'kpi-card__value tabular-nums', text: formatCurrency(summary.today_expenses, currency) }),
      el('div', { className: 'kpi-card__footer' }, el('span', { text: formatDate(summary.as_of_date) })),
    ),
    el(
      'article',
      { className: 'kpi-card' },
      el(
        'div',
        { className: 'kpi-card__top' },
        el('span', { className: 'kpi-card__label', text: 'Total Transactions' }),
        el('span', { className: 'kpi-card__icon' }, createIcon('layers', 16)),
      ),
      el('div', { className: 'kpi-card__value tabular-nums', text: String(summary.total_transaction_count) }),
      el('div', { className: 'kpi-card__footer' }, el('span', { text: 'Recorded entries' })),
    ),
  );

  /* 2. Monthly Spending Trends Card */
  const trendToggle = el(
    'div',
    { className: 'segmented', attrs: { role: 'group', 'aria-label': 'Monthly trend window' } },
    ...[6, 12].map((m) =>
      el(
        'button',
        {
          className: `segmented__btn${state.trendMonths === m ? ' is-active' : ''}`,
          attrs: { type: 'button', 'aria-pressed': String(state.trendMonths === m) },
          text: `${m}M`,
          on: { click: () => onToggleTrendMonths(m) },
        },
      ),
    ),
  );

  const chartHost = el('div', { className: 'chart-wrap' });
  const trendsTotal = trends.items.reduce((acc, i) => acc + toCents(i.total_amount), 0) / 100;

  const trendsCard = el(
    'article',
    { className: 'card' },
    el(
      'div',
      { className: 'card__header card__header--clean' },
      el(
        'div',
        {},
        el('h2', { className: 'card__title', text: 'Monthly Spending Trends' }),
        el('p', {
          className: 'card__subtitle tabular-nums',
          text: `Last ${state.trendMonths} months · Total ${formatCurrency(trendsTotal, currency)}`,
        }),
      ),
      trendToggle,
    ),
    el(
      'div',
      { className: 'card__body' },
      trends.items.every((i) => toCents(i.total_amount) === 0)
        ? el(
            'div',
            { className: 'state-panel state-panel--compact' },
            el('div', { className: 'state-panel__icon' }, createIcon('trending-up', 20)),
            el('div', { className: 'state-panel__title', text: 'No spending trends yet' }),
            el('p', { className: 'state-panel__desc', text: 'Add expenses to visualize how your monthly spending evolves over time.' }),
          )
        : chartHost,
    ),
  );

  /* 3. Category Breakdown Card */
  const periodToggle = el(
    'div',
    { className: 'segmented', attrs: { role: 'group', 'aria-label': 'Category breakdown period' } },
    ...[
      ['current_month', 'This Month'],
      ['all_time', 'All Time'],
    ].map(([key, label]) =>
      el(
        'button',
        {
          className: `segmented__btn${state.breakdownPeriod === key ? ' is-active' : ''}`,
          attrs: { type: 'button', 'aria-pressed': String(state.breakdownPeriod === key) },
          text: label,
          on: { click: () => onToggleBreakdownPeriod(key) },
        },
      ),
    ),
  );

  const donutHost = el('div', { className: 'donut-wrap' });
  const legendRows = [];
  const legendList = el('div', { className: 'breakdown-legend' });

  if (breakdown.items.length > 0) {
    breakdown.items.forEach((item, index) => {
      const meta = getCategoryMeta(item.category);
      const rowBtn = el(
        'button',
        {
          className: 'legend-row',
          attrs: { type: 'button', title: `Filter expenses by ${item.category}` },
          on: {
            mouseenter: () => donutController?.highlight(index),
            mouseleave: () => donutController?.highlight(-1),
            focus: () => donutController?.highlight(index),
            blur: () => donutController?.highlight(-1),
            click: () => onSelectCategory(item.category),
          },
        },
        el('span', { className: 'legend-row__dot', style: { backgroundColor: meta.color } }),
        el(
          'div',
          { className: 'legend-row__info' },
          el('div', { className: 'legend-row__name', text: item.category }),
          el('div', {
            className: 'legend-row__count tabular-nums',
            text: `${item.transaction_count} ${item.transaction_count === 1 ? 'entry' : 'entries'}`,
          }),
        ),
        el(
          'div',
          { className: 'legend-row__values tabular-nums' },
          el('div', { className: 'legend-row__amount', text: formatCurrency(item.total_amount, currency) }),
          el('div', { className: 'legend-row__pct', text: `${item.percentage.toFixed(1)}%` }),
        ),
      );
      legendRows.push(rowBtn);
      legendList.appendChild(rowBtn);
    });
  }

  const breakdownCard = el(
    'article',
    { className: 'card' },
    el(
      'div',
      { className: 'card__header card__header--clean' },
      el(
        'div',
        {},
        el('h2', { className: 'card__title', text: 'Category Breakdown' }),
        el('p', {
          className: 'card__subtitle',
          text: state.breakdownPeriod === 'current_month'
            ? `Spending share in ${formatMonthYear(summary.as_of_date)}`
            : 'Spending share across all time',
        }),
      ),
      periodToggle,
    ),
    el(
      'div',
      { className: 'card__body' },
      breakdown.items.length === 0
        ? el(
            'div',
            { className: 'state-panel state-panel--compact' },
            el('div', { className: 'state-panel__icon' }, createIcon('inbox', 20)),
            el('div', { className: 'state-panel__title', text: 'No expenses in this period' }),
            el('p', { className: 'state-panel__desc', text: 'Try switching to All Time or add a new expense to see your category mix.' }),
          )
        : el('div', { className: 'breakdown-layout' }, donutHost, legendList),
    ),
  );

  /* 4. Recent Transactions Card */
  let recentBody;
  if (summary.total_transaction_count === 0) {
    recentBody = el(
      'div',
      { className: 'state-panel' },
      el('div', { className: 'state-panel__icon' }, createIcon('receipt', 22)),
      el('div', { className: 'state-panel__title', text: 'No expenses recorded yet' }),
      el('p', {
        className: 'state-panel__desc',
        text: 'Start tracking your personal spending by recording your first transaction.',
      }),
      el(
        'button',
        { className: 'btn btn--primary', attrs: { type: 'button' }, on: { click: onAddExpense } },
        createIcon('plus', 15),
        'Add Your First Expense',
      ),
    );
  } else {
    recentBody = el(
      'div',
      { className: 'table-scroll' },
      el(
        'table',
        { className: 'data-table' },
        el(
          'thead',
          {},
          el(
            'tr',
            {},
            el('th', { text: 'Description' }),
            el('th', { text: 'Category' }),
            el('th', { text: 'Date' }),
            el('th', { className: 'col-amount', text: 'Amount' }),
            el('th', { className: 'col-actions', text: 'Actions' }),
          ),
        ),
        el(
          'tbody',
          {},
          ...recent.map((row) =>
            el(
              'tr',
              {},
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
              el('td', { className: 'date-cell tabular-nums', text: formatDate(row.expense_date) }),
              el('td', { className: 'col-amount tabular-nums', text: formatCurrency(row.amount, currency) }),
              el(
                'td',
                { className: 'col-actions' },
                el(
                  'div',
                  { className: 'row-actions' },
                  el(
                    'button',
                    {
                      className: 'icon-btn',
                      attrs: { type: 'button', 'aria-label': `Edit ${row.description}`, title: 'Edit' },
                      on: { click: () => onEditExpense(row) },
                    },
                    createIcon('pencil', 15),
                  ),
                  el(
                    'button',
                    {
                      className: 'icon-btn icon-btn--danger',
                      attrs: { type: 'button', 'aria-label': `Delete ${row.description}`, title: 'Delete' },
                      on: { click: () => onDeleteExpense(row) },
                    },
                    createIcon('trash', 15),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  const recentCard = el(
    'article',
    { className: 'card' },
    el(
      'div',
      { className: 'card__header' },
      el(
        'div',
        {},
        el('h2', { className: 'card__title', text: 'Recent Transactions' }),
        el('p', { className: 'card__subtitle', text: 'Your 5 most recent recorded expenses' }),
      ),
      summary.total_transaction_count > 0
        ? el(
            'button',
            { className: 'btn--link btn', attrs: { type: 'button' }, on: { click: onViewAllExpenses } },
            'View all expenses',
            createIcon('arrow-right', 15),
          )
        : null,
    ),
    el('div', { className: 'card__body card__body--flush' }, recentBody),
  );

  mount(container, pulseBanner, kpiRow, el('div', { className: 'analytics-grid' }, trendsCard, breakdownCard), recentCard);

  /* Render interactive canvas charts after DOM mount */
  if (trends.items.some((i) => toCents(i.total_amount) > 0)) {
    cleanupBarChart = renderMonthlyBarChart(chartHost, trends.items, currency);
  }
  if (breakdown.items.length > 0) {
    donutController = renderCategoryDonutChart(
      donutHost,
      breakdown.items,
      breakdown.total_amount,
      state.categoryMap,
      currency,
      {
        onHoverChange: (idx) => {
          legendRows.forEach((btn, i) => btn.classList.toggle('is-highlighted', i === idx));
        },
        onSelectCategory,
      },
    );
  }
}
