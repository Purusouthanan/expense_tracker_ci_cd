/* ==========================================================================
   Native HiDPI Canvas Charts (Zero external CDN dependencies)
   1. Monthly Spending Trends (rounded bar chart with hover tooltip)
   2. Category Breakdown (interactive donut chart with legend sync)
   ========================================================================== */

import { el, mount } from '../utils/dom.js';
import { formatCompactCurrency, formatCurrency, toCents } from '../utils/format.js';

const tooltipEl = () => document.getElementById('chart-tooltip');

function showTooltip(clientX, clientY, title, rows) {
  const tip = tooltipEl();
  if (!tip) return;
  mount(
    tip,
    el('div', { className: 'chart-tooltip__title', text: title }),
    ...rows.map(([label, value]) =>
      el(
        'div',
        { className: 'chart-tooltip__row' },
        el('span', { text: label }),
        el('span', { className: 'chart-tooltip__value', text: value }),
      ),
    ),
  );
  tip.hidden = false;

  const rect = tip.getBoundingClientRect();
  const offset = 14;
  let left = clientX + offset;
  let top = clientY - rect.height - 10;

  if (left + rect.width > window.innerWidth - 12) {
    left = clientX - rect.width - offset;
  }
  if (top < 12) {
    top = clientY + offset;
  }

  tip.style.left = `${left}px`;
  tip.style.top = `${top}px`;
}

export function hideChartTooltip() {
  const tip = tooltipEl();
  if (tip) tip.hidden = true;
}

function niceCeil(maxValue) {
  if (maxValue <= 0) return 100;
  const magnitude = 10 ** Math.floor(Math.log10(maxValue));
  const normalized = maxValue / magnitude;
  let nice;
  if (normalized <= 1) nice = 1;
  else if (normalized <= 2) nice = 2;
  else if (normalized <= 2.5) nice = 2.5;
  else if (normalized <= 5) nice = 5;
  else nice = 10;
  return nice * magnitude;
}

function drawRoundedTopRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height);
  ctx.beginPath();
  ctx.moveTo(x, y + height);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height);
  ctx.closePath();
}

/**
 * Renders the Monthly Spending Trends rounded bar chart into `container`.
 * Returns a cleanup function to disconnect ResizeObserver.
 */
export function renderMonthlyBarChart(container, items, currency = 'INR') {
  const canvas = el('canvas', {
    className: 'chart-canvas',
    attrs: { 'aria-label': 'Monthly spending trend bar chart', role: 'img' },
  });
  mount(container, canvas);

  let hoveredIndex = -1;
  let barRegions = [];

  function draw() {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const padTop = 16;
    const padRight = 14;
    const padBottom = 34;
    const padLeft = 56;
    const chartW = Math.max(0, width - padLeft - padRight);
    const chartH = Math.max(0, height - padTop - padBottom);

    const values = items.map((d) => toCents(d.total_amount) / 100);
    const maxRaw = Math.max(...values, 0);
    const yMax = niceCeil(maxRaw * 1.08);
    const ticks = 4;

    ctx.font = '500 11px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textBaseline = 'middle';

    // Horizontal gridlines & Y-axis labels
    for (let i = 0; i <= ticks; i++) {
      const ratio = i / ticks;
      const y = padTop + chartH - ratio * chartH;
      const val = yMax * ratio;

      ctx.strokeStyle = i === 0 ? '#cbd5e1' : '#e2e8f0';
      ctx.lineWidth = 1;
      if (i > 0) ctx.setLineDash([4, 4]);
      else ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(padLeft, Math.round(y) + 0.5);
      ctx.lineTo(width - padRight, Math.round(y) + 0.5);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = '#64748b';
      ctx.textAlign = 'right';
      ctx.fillText(formatCompactCurrency(val, currency), padLeft - 10, y);
    }

    // Bars
    const count = items.length;
    const slotW = chartW / Math.max(count, 1);
    const barW = Math.max(10, Math.min(46, slotW * (count > 8 ? 0.62 : 0.52)));
    barRegions = [];

    items.forEach((item, index) => {
      const val = values[index];
      const cx = padLeft + slotW * index + slotW / 2;
      const x = cx - barW / 2;
      const barH = val > 0 ? Math.max(4, (val / yMax) * chartH) : 2;
      const y = padTop + chartH - barH;
      const isHovered = index === hoveredIndex;
      const isLatest = index === count - 1;

      if (isHovered) {
        ctx.fillStyle = 'rgba(5, 150, 105, 0.06)';
        ctx.fillRect(padLeft + slotW * index + 2, padTop, slotW - 4, chartH);
      }

      if (val === 0) {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(x, padTop + chartH - 2, barW, 2);
      } else {
        ctx.fillStyle = isHovered ? '#047857' : isLatest ? '#059669' : '#0f172a';
        if (!isHovered && !isLatest) {
          ctx.fillStyle = '#1e293b';
        }
        drawRoundedTopRect(ctx, x, y, barW, barH, 6);
        ctx.fill();

        // Subtle emerald top accent strip on latest month
        if (isLatest && !isHovered) {
          ctx.fillStyle = '#10b981';
          drawRoundedTopRect(ctx, x, y, barW, Math.min(6, barH), 6);
          ctx.fill();
        }
      }

      // X-axis label
      ctx.fillStyle = isHovered || isLatest ? '#0f172a' : '#64748b';
      ctx.font = `${isHovered || isLatest ? '600' : '500'} 11px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const label = item.short_label || item.label.split(' ')[0];
      ctx.fillText(label, cx, padTop + chartH + 10);

      barRegions.push({
        index,
        item,
        left: padLeft + slotW * index,
        right: padLeft + slotW * (index + 1),
      });
    });
  }

  function handleMove(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const hit = barRegions.find((r) => x >= r.left && x <= r.right);

    if (hit) {
      if (hoveredIndex !== hit.index) {
        hoveredIndex = hit.index;
        draw();
      }
      canvas.style.cursor = 'pointer';
      showTooltip(event.clientX, event.clientY, hit.item.label, [
        ['Total spent', formatCurrency(hit.item.total_amount, currency)],
        ['Transactions', String(hit.item.transaction_count)],
      ]);
    } else if (hoveredIndex !== -1) {
      hoveredIndex = -1;
      canvas.style.cursor = 'default';
      hideChartTooltip();
      draw();
    }
  }

  function handleLeave() {
    if (hoveredIndex !== -1) {
      hoveredIndex = -1;
      draw();
    }
    canvas.style.cursor = 'default';
    hideChartTooltip();
  }

  canvas.addEventListener('mousemove', handleMove);
  canvas.addEventListener('mouseleave', handleLeave);

  const observer = new ResizeObserver(draw);
  observer.observe(container);
  draw();

  return () => {
    observer.disconnect();
    canvas.removeEventListener('mousemove', handleMove);
    canvas.removeEventListener('mouseleave', handleLeave);
    hideChartTooltip();
  };
}

/**
 * Renders an interactive Category Breakdown Donut chart with center total readout.
 * Syncs hover highlights with external legend rows via callbacks.
 */
export function renderCategoryDonutChart(
  container,
  items,
  totalAmount,
  categoryMap,
  currency = 'INR',
  { onHoverChange, onSelectCategory } = {},
) {
  const size = 184;
  const canvas = el('canvas', {
    className: 'chart-canvas',
    attrs: {
      width: String(size),
      height: String(size),
      'aria-label': 'Category spending breakdown donut chart',
      role: 'img',
    },
  });

  const centerLabel = el('span', { className: 'donut-center__label', text: 'Total' });
  const centerValue = el('span', {
    className: 'donut-center__value tabular-nums',
    text: formatCurrency(totalAmount, currency),
  });
  const centerOverlay = el('div', { className: 'donut-center' }, centerLabel, centerValue);

  mount(container, canvas, centerOverlay);

  let activeIndex = -1;
  let slices = [];

  const totalCents = toCents(totalAmount);

  function computeSlices() {
    const gap = items.length > 1 ? 0.025 : 0;
    let angle = -Math.PI / 2;
    slices = items.map((item) => {
      const valueCents = toCents(item.total_amount);
      const sweep = totalCents > 0 ? (valueCents / totalCents) * Math.PI * 2 : 0;
      const startAngle = angle + gap / 2;
      const endAngle = angle + Math.max(sweep - gap / 2, 0.005);
      angle += sweep;
      const meta = categoryMap[item.category] || { color: '#475569' };
      return { item, startAngle, endAngle, color: meta.color };
    });
  }

  function updateCenter() {
    if (activeIndex >= 0 && items[activeIndex]) {
      centerLabel.textContent = items[activeIndex].category;
      centerValue.textContent = formatCurrency(items[activeIndex].total_amount, currency);
    } else {
      centerLabel.textContent = 'Total';
      centerValue.textContent = formatCurrency(totalAmount, currency);
    }
  }

  function draw() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const baseRadius = 76;
    const baseThickness = 22;

    if (!items.length || totalCents <= 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius, 0, Math.PI * 2);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = baseThickness;
      ctx.stroke();
      return;
    }

    slices.forEach((slice, index) => {
      const isHighlighted = index === activeIndex;
      const dimOthers = activeIndex !== -1 && !isHighlighted;

      ctx.save();
      ctx.beginPath();
      ctx.arc(
        cx,
        cy,
        isHighlighted ? baseRadius + 3 : baseRadius,
        slice.startAngle,
        slice.endAngle,
      );
      ctx.strokeStyle = slice.color;
      ctx.globalAlpha = dimOthers ? 0.3 : 1;
      ctx.lineWidth = isHighlighted ? baseThickness + 4 : baseThickness;
      ctx.lineCap = 'butt';
      ctx.stroke();
      ctx.restore();
    });
  }

  function hitTest(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left - size / 2;
    const y = event.clientY - rect.top - size / 2;
    const dist = Math.hypot(x, y);
    if (dist < 50 || dist > 92) return -1;

    let theta = Math.atan2(y, x);
    if (theta < -Math.PI / 2) theta += Math.PI * 2;

    return slices.findIndex((s) => theta >= s.startAngle && theta <= s.endAngle);
  }

  function setHighlight(index) {
    if (activeIndex === index) return;
    activeIndex = index;
    updateCenter();
    draw();
    if (typeof onHoverChange === 'function') {
      onHoverChange(index);
    }
  }

  function handleMove(event) {
    const idx = hitTest(event);
    setHighlight(idx);
    if (idx >= 0) {
      const item = items[idx];
      canvas.style.cursor = 'pointer';
      showTooltip(event.clientX, event.clientY, item.category, [
        ['Amount', formatCurrency(item.total_amount, currency)],
        ['Share', `${item.percentage.toFixed(1)}%`],
        ['Transactions', String(item.transaction_count)],
      ]);
    } else {
      canvas.style.cursor = 'default';
      hideChartTooltip();
    }
  }

  function handleLeave() {
    setHighlight(-1);
    canvas.style.cursor = 'default';
    hideChartTooltip();
  }

  function handleClick(event) {
    const idx = hitTest(event);
    if (idx >= 0 && typeof onSelectCategory === 'function') {
      onSelectCategory(items[idx].category);
    }
  }

  canvas.addEventListener('mousemove', handleMove);
  canvas.addEventListener('mouseleave', handleLeave);
  canvas.addEventListener('click', handleClick);

  computeSlices();
  updateCenter();
  draw();

  return {
    highlight: setHighlight,
    destroy: () => {
      canvas.removeEventListener('mousemove', handleMove);
      canvas.removeEventListener('mouseleave', handleLeave);
      canvas.removeEventListener('click', handleClick);
      hideChartTooltip();
    },
  };
}
