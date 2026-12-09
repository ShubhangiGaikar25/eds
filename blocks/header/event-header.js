import { getConfig, getMetadata, loadStyle } from '../../scripts/ak.js';
import { loadFragment } from '../fragment/fragment.js';
import loadUdex from '../../scripts/udex.js';

const HOME_URL = 'https://www.sap.com';
const LOGO_TEXT = 'SAP';

const titleCase = (id) => id
  .split('-')
  .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
  .join(' ');

/**
 * Reads the logo, event name and Register button from the authored "header" page.
 * The logo falls back to text if the image is missing or failed to upload.
 * The event name is a plain-text cell on the header page (e.g. "SAP NOW AI Tour Germany",
 * as on sap.com). Header pages without one (e.g. HR Connect) show no name.
 * Page metadata can't set or change any of these.
 */
function readHeaderPage(page) {
  // Only the Header table counts (the page may also hold a Side Nav table)
  const content = page.querySelector('.header') || page;
  const img = content.querySelector('img');
  const logo = img && img.getAttribute('src') !== 'about:error' ? img : null;
  const register = content.querySelector('a.btn') || content.querySelector('strong a');
  const nameCell = [...content.querySelectorAll('p, div')]
    .find((el) => !el.querySelector('a, img, picture, p, div') && el.textContent.trim());
  return {
    logo,
    homeUrl: img?.closest('a')?.href || HOME_URL,
    register,
    siteLabel: nameCell?.textContent.trim() || '',
  };
}

/**
 * Optional side menu (a "Side Nav" table on the header page, e.g. SAP NOW events):
 * placed in a left column next to the page content.
 */
function placeSideNav(page) {
  const nav = page.querySelector('.side-nav');
  const main = document.querySelector('main');
  if (!nav || !main) return;
  const aside = document.createElement('aside');
  aside.className = 'event-side-nav';
  aside.append(nav);
  main.prepend(aside);
  document.body.classList.add('has-side-nav');
}

/**
 * Jump links from the sections of the current page that have an id
 * (set with section-metadata "id"). Pages without such sections get none.
 */
function readSections() {
  return [...document.querySelectorAll('main > div[id]')].map((section) => {
    // Headings get automatic ids; drop one that repeats its section's id (ids must be unique)
    section.querySelector(`[id="${section.id}"]`)?.removeAttribute('id');
    return { section, href: `#${section.id}`, label: section.dataset.navLabel || titleCase(section.id) };
  });
}

/**
 * Calls onChange(section) whenever a different section is in the middle of the viewport,
 * and onChange(null) when none is (e.g. back at the hero), so no link stays marked
 */
function watchCurrentSection(links, onChange) {
  if (!links.length) return;
  const inView = new Set();
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) inView.add(entry.target);
      else inView.delete(entry.target);
    });
    const current = links.map(({ section }) => section).filter((s) => inView.has(s)).pop();
    onChange(current || null);
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach(({ section }) => observer.observe(section));
}

/* ---------- Plain header: shows first, and stays if UDEX can't load ---------- */

function buildPlainHeader({ logo, homeUrl, register }, links) {
  const bar = document.createElement('div');
  bar.className = 'event-header';

  const brand = document.createElement('a');
  brand.className = 'event-header-brand';
  brand.href = homeUrl;
  if (logo) {
    const logoImg = logo.cloneNode(true);
    logoImg.loading = 'eager';
    if (!logoImg.alt) logoImg.alt = LOGO_TEXT;
    brand.append(logoImg);
  } else {
    brand.textContent = LOGO_TEXT;
  }
  bar.append(brand);

  if (links.length) {
    const nav = document.createElement('nav');
    nav.className = 'event-header-nav';
    nav.setAttribute('aria-label', 'Event sections');
    const list = document.createElement('ul');
    const anchors = links.map(({ href, label }) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = href;
      a.textContent = label;
      li.append(a);
      list.append(li);
      return a;
    });
    nav.append(list);
    bar.append(nav);
    watchCurrentSection(links, (section) => {
      anchors.forEach((a, i) => {
        if (links[i].section === section) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    });
  }

  if (register) {
    const actions = document.createElement('p');
    actions.className = 'event-header-actions';
    const button = register.cloneNode(true);
    button.classList.add('btn', 'btn-primary');
    actions.append(button);
    bar.append(actions);
  }
  return bar;
}

/* ---------- UDEX masthead (Layer 3): replaces the plain header once loaded ---------- */

function createMastheadItem({ href, label }) {
  const item = document.createElement('udex-masthead-item');
  item.setAttribute('href', href);
  item.setAttribute('label', label);
  item.textContent = label;
  return item;
}

function buildMasthead(data, links, eventRoot) {
  const {
    logo, homeUrl, register, siteLabel,
  } = data;
  const shell = document.createElement('udex-masthead-shell');
  shell.setAttribute('home-url', homeUrl);
  if (logo) {
    shell.setAttribute('logo-url', logo.currentSrc || logo.src);
    shell.setAttribute('logo-alt', logo.alt || LOGO_TEXT);
  }
  if (siteLabel) {
    shell.setAttribute('site-label', siteLabel);
    shell.setAttribute('site-label-url', `${eventRoot}home`);
  }

  const items = links.map(createMastheadItem);
  shell.append(...items);

  // Only events with jump links get the mobile menu. Without them (e.g. mid-size) the menu
  // would hold nothing but Register now, which already shows in the bar, so the phone
  // header keeps just the logo and the button, as on VEP.
  if (links.length) {
    const mobileMenu = document.createElement('udex-masthead-mobile-menu');
    mobileMenu.slot = 'mobileMenu';
    mobileMenu.append(...links.map(createMastheadItem));
    // The shell hides its right-hand area on small screens, so Register now becomes the
    // last mobile-menu entry. (Not the "exploreSapMobileButton" slot: it is reserved for
    // SAP's Explore menu and throws "getSubItems is not a function" with a plain link.)
    if (register) {
      const label = register.textContent.trim();
      mobileMenu.append(createMastheadItem({ href: register.href, label }));
    }
    shell.append(mobileMenu);
  }

  watchCurrentSection(links, (section) => {
    items.forEach((item, i) => { item.selected = links[i].section === section; });
  });

  // The shell has no slot for a call to action; its right-hand "support" area
  // lines the button up with the masthead's own padding at every screen size.
  if (register) {
    const button = register.cloneNode(true);
    button.classList.add('btn', 'btn-primary', 'event-masthead-register');
    button.slot = 'support';
    shell.append(button);
  }

  const bar = document.createElement('div');
  bar.className = 'event-masthead';
  bar.append(shell);

  // Below 1280px the masthead switches to its mobile layout and hides the right-hand area.
  // Keep Register now visible next to the menu button (CSS shows it below 1280px only),
  // and hide it while the menu is open (the menu has its own Register now entry).
  if (register) {
    const cta = register.cloneNode(true);
    cta.classList.add('btn', 'btn-primary', 'event-masthead-cta');
    bar.append(cta);
    shell.addEventListener('mobile-menu-open', () => bar.classList.add('is-menu-open'));
    shell.addEventListener('mobile-menu-close', () => bar.classList.remove('is-menu-open'));
  }
  return bar;
}

/**
 * Event header: SAP logo, optional event name, jump links, Register now,
 * and an optional side menu.
 * Jump links come from sections with an id; pages without such sections get none.
 * Content comes from the "header" page in the event's own folder,
 * so it can't be swapped through page metadata.
 * @param {Element} el The <header> element
 * @param {string} eventRoot The event folder, e.g. "/blueprints/hr-connect/"
 */
export default async function decorateEventHeader(el, eventRoot) {
  const { codeBase } = getConfig();
  const style = loadStyle(`${codeBase}/blocks/header/event-header.css`);
  document.body.classList.add('event-page');

  const content = await loadFragment(`${eventRoot}header`);
  placeSideNav(content);
  const data = readHeaderPage(content);
  // Registration pages (page metadata "page-type: registration", like VEP's page types)
  // show only the logo: no Register now on the registration form or its thank-you pages
  if (getMetadata('page-type')?.toLowerCase() === 'registration') data.register = null;
  const links = readSections();

  await style;
  const plain = buildPlainHeader(data, links);
  el.append(plain);

  try {
    await loadUdex('udex-masthead');
    const masthead = buildMasthead(data, links, eventRoot);
    await customElements.whenDefined('udex-masthead-shell');
    el.append(masthead);
    // Pages with jump links keep the plain header for 1201–1279px wide, where the UDEX
    // header would move the links into its menu (CSS picks which one shows)
    if (!links.length) plain.remove();
  } catch (ex) {
    // Keep the plain header; log for diagnosis
    getConfig().log?.(ex, el);
  }
}
