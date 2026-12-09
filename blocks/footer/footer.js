import { getConfig, getMetadata } from '../../scripts/ak.js';
import { loadFragment } from '../fragment/fragment.js';
import { getSvg } from '../../scripts/utils/svg.js';

const FOOTER_PATH = '/fragments/nav/footer';

// Links to these sites show as icons (img/icons/{name}.svg)
const SOCIAL = {
  'facebook.com': 'facebook',
  'youtube.com': 'youtube',
  'linkedin.com': 'linkedin',
  'instagram.com': 'instagram',
};

const BACK_TO_TOP = /seitenanfang|back to top|nach oben/i;

function socialName(a) {
  try {
    const host = new URL(a.href).hostname.replace(/^www\./, '');
    const found = Object.entries(SOCIAL).find(([domain]) => host.endsWith(domain));
    return found ? found[1] : null;
  } catch {
    return null;
  }
}

/**
 * Footer sections are recognised by their content, not their position:
 * rating box, brand (logo), link columns (headings + lists), legal links,
 * copyright (©) and social icons. Footers with only legal links + copyright still work.
 */
function sectionType(section) {
  if (section.querySelector('.rating')) return 'rating';
  const links = [...section.querySelectorAll('a')];
  if (links.length && links.every(socialName)) return 'social';
  if (section.textContent.includes('©')) return 'copyright';
  if (section.querySelector('h2, h3, h4')) return 'links';
  if (section.querySelector('img')) return 'brand';
  return 'legal';
}

function decorateSocial(section) {
  section.querySelectorAll('a').forEach((a) => {
    const name = socialName(a);
    const label = a.textContent.trim() || name;
    a.setAttribute('aria-label', label);
    a.title = label;
    a.target = '_blank';
    a.rel = 'noopener';
    a.replaceChildren(getSvg({ name }));
  });
}

function decorateBackToTop(fragment) {
  const link = [...fragment.querySelectorAll('a')].find((a) => BACK_TO_TOP.test(a.textContent));
  if (!link) return;
  const label = link.textContent.trim();
  link.classList.add('footer-top');
  link.setAttribute('aria-label', label);
  link.title = label;
  link.replaceChildren(getSvg({ name: 'arrow-top' }));
  link.addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

/**
 * loads and decorates the footer
 * @param {Element} el The footer element
 */
export default async function init(el) {
  const { locale } = getConfig();
  const footerMeta = getMetadata('footer');
  const path = footerMeta || FOOTER_PATH;
  try {
    const fragment = await loadFragment(`${locale.prefix}${path}`);
    fragment.classList.add('footer-content');

    const sections = [...fragment.querySelectorAll('.section')];
    sections.forEach((section) => {
      const type = sectionType(section);
      section.classList.add(`section-${type}`);
      if (type === 'social') decorateSocial(section);
    });
    decorateBackToTop(fragment);

    // The rating band spans the full width, above the footer content
    const rating = fragment.querySelector('.section-rating');
    if (rating) el.append(rating);
    el.append(fragment);
  } catch (e) {
    throw Error(e);
  }
}
