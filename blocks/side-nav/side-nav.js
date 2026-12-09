import { getSvg } from '../../scripts/utils/svg.js';

/*
 * Side Nav (event side menu, like sap.com event pages). Authored on the event's "header" page:
 *   | Side Nav |
 *   | Germany |                         ← title (plain text)
 *   | Überblick → /de/events/…/home |   ← links (one per row, or a list)
 *   | **Für 2027 voranmelden** → … |    ← bold link = button
 * The event header moves the menu next to the page content (left column from 980px;
 * a bar under the header with a drop-down below 980px).
 */

let count = 0;

const samePage = (a) => {
  try {
    const strip = (p) => p.replace(/\/$/, '').replace(/\.html$/, '');
    return strip(new URL(a.href).pathname) === strip(window.location.pathname);
  } catch {
    return false;
  }
};

export default function init(el) {
  let title = '';
  const links = [];
  let cta = null;
  [...el.querySelectorAll(':scope > div')].forEach((row) => {
    const anchors = [...row.querySelectorAll('a')];
    if (!anchors.length) {
      title ||= row.textContent.trim();
      return;
    }
    anchors.forEach((a) => {
      if (!cta && (a.classList.contains('btn') || a.closest('strong'))) cta = a;
      else links.push(a);
    });
  });

  count += 1;
  const panelId = `side-nav-panel-${count}`;
  const current = links.find(samePage) || links[0];

  const nav = document.createElement('nav');
  nav.className = 'side-nav-inner';
  if (title) nav.setAttribute('aria-label', title);

  // Small screens: a bar that opens the menu
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'side-nav-toggle';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', panelId);
  const toggleText = document.createElement('span');
  toggleText.className = 'side-nav-toggle-text';
  const toggleTitle = document.createElement('span');
  toggleTitle.className = 'side-nav-toggle-title';
  toggleTitle.textContent = title;
  const toggleCurrent = document.createElement('span');
  toggleCurrent.className = 'side-nav-toggle-current';
  if (current) toggleCurrent.append(getSvg({ name: 'chevron-double-left' }), current.textContent.trim());
  toggleText.append(toggleTitle, toggleCurrent);
  toggle.append(toggleText, getSvg({ name: 'chevron-down', className: 'side-nav-chevron' }));

  // Large screens: title above the links
  const heading = document.createElement('p');
  heading.className = 'side-nav-title';
  heading.textContent = title;

  const panel = document.createElement('div');
  panel.className = 'side-nav-panel';
  panel.id = panelId;
  if (links.length) {
    const list = document.createElement('ul');
    list.className = 'side-nav-links';
    links.forEach((a) => {
      const li = document.createElement('li');
      a.className = '';
      if (samePage(a)) a.setAttribute('aria-current', 'page');
      a.prepend(getSvg({ name: 'chevron-double-left' }));
      li.append(a);
      list.append(li);
    });
    panel.append(list);
  }
  if (cta) {
    const p = document.createElement('p');
    p.className = 'side-nav-cta';
    cta.classList.add('btn', 'btn-primary');
    p.append(cta);
    panel.append(p);
  }

  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    el.classList.toggle('is-open', open);
  };
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  el.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !el.classList.contains('is-open')) return;
    setOpen(false);
    toggle.focus();
  });

  nav.append(toggle, heading, panel);
  el.replaceChildren(nav);
}
