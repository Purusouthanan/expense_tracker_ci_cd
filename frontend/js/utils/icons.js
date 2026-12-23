/* ==========================================================================
   Crisp Stroke SVG Icon System (Lucide-inspired, zero emojis)
   All paths are static hardcoded constants (never user input).
   ========================================================================== */

const SVG_NS = 'http://www.w3.org/2000/svg';

const ICON_PATHS = {
  'brand-mark': [
    ['path', { d: 'M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z' }],
    ['path', { d: 'M4 10h16' }],
    ['path', { d: 'M8 14.5h3.5' }],
  ],
  'layout-dashboard': [
    ['rect', { x: '3', y: '3', width: '7', height: '9', rx: '1.5' }],
    ['rect', { x: '14', y: '3', width: '7', height: '5', rx: '1.5' }],
    ['rect', { x: '14', y: '12', width: '7', height: '9', rx: '1.5' }],
    ['rect', { x: '3', y: '16', width: '7', height: '5', rx: '1.5' }],
  ],
  'receipt': [
    ['path', { d: 'M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z' }],
    ['path', { d: 'M8 7h8' }],
    ['path', { d: 'M8 11h8' }],
    ['path', { d: 'M8 15h5' }],
  ],
  'wallet': [
    ['path', { d: 'M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2' }],
    ['path', { d: 'M21 12a2 2 0 0 0-2-2h-5a2 2 0 0 0 0 4h5a2 2 0 0 0 2-2z' }],
  ],
  'calendar': [
    ['rect', { x: '3', y: '4', width: '18', height: '18', rx: '2' }],
    ['line', { x1: '16', y1: '2', x2: '16', y2: '6' }],
    ['line', { x1: '8', y1: '2', x2: '8', y2: '6' }],
    ['line', { x1: '3', y1: '10', x2: '21', y2: '10' }],
  ],
  'clock': [
    ['circle', { cx: '12', cy: '12', r: '9' }],
    ['polyline', { points: '12 7 12 12 15.5 14' }],
  ],
  'layers': [
    ['polygon', { points: '12 2 2 7 12 12 22 7 12 2' }],
    ['polyline', { points: '2 17 12 22 22 17' }],
    ['polyline', { points: '2 12 12 17 22 12' }],
  ],
  'plus': [
    ['line', { x1: '12', y1: '5', x2: '12', y2: '19' }],
    ['line', { x1: '5', y1: '12', x2: '19', y2: '12' }],
  ],
  'search': [
    ['circle', { cx: '11', cy: '11', r: '7.5' }],
    ['line', { x1: '20', y1: '20', x2: '16.65', y2: '16.65' }],
  ],
  'x': [
    ['line', { x1: '18', y1: '6', x2: '6', y2: '18' }],
    ['line', { x1: '6', y1: '6', x2: '18', y2: '18' }],
  ],
  'menu': [
    ['line', { x1: '3', y1: '6', x2: '21', y2: '6' }],
    ['line', { x1: '3', y1: '12', x2: '21', y2: '12' }],
    ['line', { x1: '3', y1: '18', x2: '21', y2: '18' }],
  ],
  'pencil': [
    ['path', { d: 'M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z' }],
    ['path', { d: 'm15 5 4 4' }],
  ],
  'trash': [
    ['path', { d: 'M3 6h18' }],
    ['path', { d: 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6' }],
    ['path', { d: 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' }],
    ['line', { x1: '10', y1: '11', x2: '10', y2: '17' }],
    ['line', { x1: '14', y1: '11', x2: '14', y2: '17' }],
  ],
  'eye': [
    ['path', { d: 'M2.06 12.35a1 1 0 0 1 0-.7C3.42 7.6 7.36 4.5 12 4.5s8.58 3.1 9.94 7.15a1 1 0 0 1 0 .7C20.58 16.4 16.64 19.5 12 19.5s-8.58-3.1-9.94-7.15Z' }],
    ['circle', { cx: '12', cy: '12', r: '3' }],
  ],
  'arrow-right': [
    ['line', { x1: '5', y1: '12', x2: '19', y2: '12' }],
    ['polyline', { points: '12 5 19 12 12 19' }],
  ],
  'arrow-up': [
    ['line', { x1: '12', y1: '19', x2: '12', y2: '5' }],
    ['polyline', { points: '6 11 12 5 18 11' }],
  ],
  'arrow-down': [
    ['line', { x1: '12', y1: '5', x2: '12', y2: '19' }],
    ['polyline', { points: '6 13 12 19 18 13' }],
  ],
  'arrow-up-down': [
    ['path', { d: 'm7 15 5 5 5-5' }],
    ['path', { d: 'm7 9 5-5 5 5' }],
  ],
  'chevron-left': [
    ['polyline', { points: '15 18 9 12 15 6' }],
  ],
  'chevron-right': [
    ['polyline', { points: '9 18 15 12 9 6' }],
  ],
  'trending-up': [
    ['polyline', { points: '22 7 13.5 15.5 8.5 10.5 2 17' }],
    ['polyline', { points: '16 7 22 7 22 13' }],
  ],
  'trending-down': [
    ['polyline', { points: '22 17 13.5 8.5 8.5 13.5 2 7' }],
    ['polyline', { points: '16 17 22 17 22 11' }],
  ],
  'check-circle': [
    ['circle', { cx: '12', cy: '12', r: '9' }],
    ['polyline', { points: '8.5 12.5 11 15 15.8 9.5' }],
  ],
  'alert-circle': [
    ['circle', { cx: '12', cy: '12', r: '9' }],
    ['line', { x1: '12', y1: '8', x2: '12', y2: '12' }],
    ['line', { x1: '12', y1: '16', x2: '12.01', y2: '16' }],
  ],
  'alert-triangle': [
    ['path', { d: 'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z' }],
    ['line', { x1: '12', y1: '9', x2: '12', y2: '13' }],
    ['line', { x1: '12', y1: '17', x2: '12.01', y2: '17' }],
  ],
  'database': [
    ['ellipse', { cx: '12', cy: '5', rx: '8', ry: '3' }],
    ['path', { d: 'M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5' }],
    ['path', { d: 'M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3' }],
  ],
  'inbox': [
    ['polyline', { points: '22 12 16 12 14 15 10 15 8 12 2 12' }],
    ['path', { d: 'M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z' }],
  ],
  'filter': [
    ['polygon', { points: '22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3' }],
  ],
  'refresh': [
    ['path', { d: 'M21 12a9 9 0 1 1-2.64-6.36' }],
    ['polyline', { points: '21 3 21 9 15 9' }],
  ],
  /* Category Icons */
  'utensils': [
    ['path', { d: 'M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2' }],
    ['path', { d: 'M7 2v20' }],
    ['path', { d: 'M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7' }],
  ],
  'car': [
    ['path', { d: 'M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2' }],
    ['circle', { cx: '6.5', cy: '16.5', r: '2.5' }],
    ['circle', { cx: '16.5', cy: '16.5', r: '2.5' }],
  ],
  'shopping-bag': [
    ['path', { d: 'M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z' }],
    ['path', { d: 'M3 6h18' }],
    ['path', { d: 'M16 10a4 4 0 0 1-8 0' }],
  ],
  'film': [
    ['rect', { x: '2', y: '2', width: '20', height: '20', rx: '2.18' }],
    ['line', { x1: '7', y1: '2', x2: '7', y2: '22' }],
    ['line', { x1: '17', y1: '2', x2: '17', y2: '22' }],
    ['line', { x1: '2', y1: '12', x2: '22', y2: '12' }],
    ['line', { x1: '2', y1: '7', x2: '7', y2: '7' }],
    ['line', { x1: '2', y1: '17', x2: '7', y2: '17' }],
    ['line', { x1: '17', y1: '17', x2: '22', y2: '17' }],
    ['line', { x1: '17', y1: '7', x2: '22', y2: '7' }],
  ],
  'heart-pulse': [
    ['path', { d: 'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z' }],
    ['path', { d: 'M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27' }],
  ],
  'graduation-cap': [
    ['path', { d: 'M22 10 12 5 2 10l10 5 10-5Z' }],
    ['path', { d: 'M6 12v5c0 1.66 2.69 3 6 3s6-1.34 6-3v-5' }],
  ],
  'tag': [
    ['path', { d: 'M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z' }],
    ['circle', { cx: '7.5', cy: '7.5', r: '1' }],
  ],
};

export function createIcon(name, size = 16, strokeWidth = 1.75) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', String(strokeWidth));
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  const primitives = ICON_PATHS[name] || ICON_PATHS['tag'];
  for (const [tag, attrs] of primitives) {
    const child = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) {
      child.setAttribute(key, value);
    }
    svg.appendChild(child);
  }
  return svg;
}

/**
 * Hydrates all static [data-icon] placeholders in the DOM.
 */
export function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((slot) => {
    if (slot.firstChild) return;
    const size = Number(slot.dataset.iconSize) || 16;
    slot.appendChild(createIcon(slot.dataset.icon, size));
  });
}
