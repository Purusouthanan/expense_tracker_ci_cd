/* ==========================================================================
   Safe DOM Helpers (XSS-safe: always uses textContent for untrusted text)
   ========================================================================== */

/**
 * Creates a DOM element with attributes, classes, event listeners, and children.
 * String children are ALWAYS inserted as text nodes via textContent semantics.
 */
export function el(tag, options = {}, ...children) {
  const node = document.createElement(tag);

  if (options.className) {
    node.className = options.className;
  }
  if (options.text !== undefined && options.text !== null) {
    node.textContent = String(options.text);
  }
  if (options.attrs) {
    for (const [key, value] of Object.entries(options.attrs)) {
      if (value !== undefined && value !== null && value !== false) {
        node.setAttribute(key, value === true ? '' : String(value));
      }
    }
  }
  if (options.dataset) {
    for (const [key, value] of Object.entries(options.dataset)) {
      if (value !== undefined && value !== null) {
        node.dataset[key] = String(value);
      }
    }
  }
  if (options.style) {
    Object.assign(node.style, options.style);
  }
  if (options.on) {
    for (const [event, handler] of Object.entries(options.on)) {
      if (typeof handler === 'function') {
        node.addEventListener(event, handler);
      }
    }
  }

  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    if (child instanceof Node) {
      node.appendChild(child);
    } else {
      node.appendChild(document.createTextNode(String(child)));
    }
  }

  return node;
}

/**
 * Removes all children cleanly.
 */
export function clear(node) {
  while (node.firstChild) {
    node.removeChild(node.firstChild);
  }
  return node;
}

/**
 * Replaces a node's children with the provided elements/nodes.
 */
export function mount(node, ...children) {
  clear(node);
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.appendChild(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}
