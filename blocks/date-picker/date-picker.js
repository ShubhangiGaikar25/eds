import loadUdex from '../../scripts/udex.js';

// UDEX defaults to the English "MMM dd, yyyy"; set the format per page language
const FORMATS = { de: 'dd.MM.yyyy' };

async function render(el) {
  const label = el.textContent.trim() || 'Date';
  await loadUdex('udex-date-picker');

  const picker = document.createElement('udex-date-picker');
  picker.setAttribute('label', label);
  picker.setAttribute('accessible-name', label);
  const format = FORMATS[document.documentElement.lang.split('-')[0]];
  if (format) picker.setAttribute('format-pattern', format);

  el.replaceChildren(picker);
}

/**
 * Date picker (UDEX web component, Layer 3).
 * Row 1 = label. UDEX loads only when the block is about to scroll into view.
 * Listen for "selection-change" to read the chosen date.
 * @param {Element} el The block element
 */
export default function init(el) {
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    render(el);
  }, { rootMargin: '200px' });
  observer.observe(el);
}