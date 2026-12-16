/*
 * What event pages may use: page metadata, section settings, templates and blocks.
 * Nothing runs on import. DRAFT lists from today's event pages; designer sign-off Q-C1/Q-C4.
 * Anything else is ignored with a console.warn only (author feedback: Phase B panel).
 */

const EVENT_FOLDERS = ['events', 'blueprints'];

// Page metadata that can't turn off or swap the header/footer on event pages
const LOCKED_META = ['header', 'footer'];

// Section Metadata rows and their allowed values. Other data-* (id, nav-label) stay untouched.
export const SECTION_SETTINGS = {
  grid: ['0', '2', '3', '4'],
  gap: ['xs', 's', 'm', 'l', 'xl', 'xxl'],
  spacing: ['xs', 's', 'm', 'l', 'xl', 'xxl'],
  container: ['2', '4', '6'],
  layout: ['bento'],
};

// Section backgrounds are names, not colours. Each name is a UDEX colour token.
export const SECTION_BACKGROUNDS = {
  grey: '--udexColorGrey1',
  'light-blue': '--udexColorBlue1',
  navy: '--udexColorBlue11',
  dark: '--udexColorGrey11',
};

// Section styles (the "style" row)
export const SECTION_STYLES = ['center', 'container'];

// Background images only from this site: its branch previews and live addresses, and images
// uploaded to its DA folder. Change these when the site moves to SAP.
export const OWN_IMAGE_SOURCES = [
  /^https:\/\/[a-z0-9-]+--eds--shubhangigaikar25\.aem\.(page|live)\//i,
  /^https:\/\/content\.da\.live\/shubhangigaikar25\/eds\//i,
];

// Templates and the blocks (with their variants) each one allows
export const TEMPLATES = {
  'event-detail': { table: ['details'] },
  'hr-connect': {
    hero: [], accordion: ['agenda'], columns: ['speaker', 'location'], sponsors: [], registration: [],
  },
  'mid-size': {
    hero: [], accordion: ['agenda'], columns: ['speaker'], registration: [],
  },
  'sap-now': {
    hero: [], columns: ['speaker'], table: [], sponsors: [], 'date-picker': [],
  },
};

// Event pages without a template (e.g. the test event)
export const NO_TEMPLATE_BLOCKS = {
  hero: ['center'], card: [], accordion: [], 'date-picker': [],
};

// An event's own header page (<event>/header): only the Header and Side Nav tables
export const HEADER_PAGE_BLOCKS = { header: [], 'side-nav': [] };

// Unknown template (e.g. a typo): every block and variant any template allows
export const ANY_TEMPLATE_BLOCKS = [NO_TEMPLATE_BLOCKS, ...Object.values(TEMPLATES)]
  .reduce((all, blocks) => {
    Object.entries(blocks).forEach(([name, variants]) => {
      all[name] = [...new Set([...(all[name] ?? []), ...variants])];
    });
    return all;
  }, {});

// eslint-disable-next-line no-console
const warn = (msg) => console.warn(`[Guard] Ignored ${msg} on event page ${window.location.pathname}`);

// Event and blueprint pages, with optional language folder e.g. /de/events/, /fr/events/
export function isEventPage(pathname, locales = {}) {
  const prefixes = Object.keys(locales).filter(Boolean).join('|');
  return new RegExp(`^(?:${prefixes})?/(?:${EVENT_FOLDERS.join('|')})/[^/]+/`).test(pathname);
}

// Same normalisation Author Kit uses to load templates/<name>/<name>.css
const templateName = (value) => value.trim().replaceAll(' ', '-').toLowerCase();

export function guardLayoutMeta(doc = document) {
  LOCKED_META.forEach((name) => doc.head.querySelectorAll(`meta[name="${name}"]`).forEach((meta) => {
    warn(`"${name}: ${meta.content}"`);
    meta.remove();
  }));
}

// Returns the rejected template name, so checkBlocks can use ANY_TEMPLATE_BLOCKS for the page
export function guardTemplate(doc = document) {
  const meta = doc.head.querySelector('meta[name="template"]');
  if (!meta || TEMPLATES[templateName(meta.content)]) return undefined;
  warn(`template "${meta.content}"`);
  meta.remove();
  return meta.content;
}

function isOwnImage(value) {
  const url = value.trim();
  // Only full image addresses count (a colour name like "hotpink" is not an image)
  if (!/^https?:\/\//i.test(url)) return false;
  try {
    if (new URL(url).origin === window.location.origin) return true;
  } catch {
    return false;
  }
  return OWN_IMAGE_SOURCES.some((source) => source.test(url));
}

// Runs in section-metadata.js, so sections in fragments are covered too
export function cleanSection(section) {
  Object.entries(SECTION_SETTINGS).forEach(([key, allowed]) => {
    const value = section.dataset[key];
    if (value === undefined) return;
    const normalized = value.trim().toLowerCase();
    if (allowed.includes(normalized)) {
      section.dataset[key] = normalized;
    } else {
      warn(`section ${key} "${value}"`);
      delete section.dataset[key];
    }
  });

  const { background } = section.dataset;
  if (background !== undefined) {
    const token = SECTION_BACKGROUNDS[background.trim().toLowerCase()];
    if (token) {
      section.dataset.background = `var(${token})`;
    } else if (!isOwnImage(background)) {
      warn(`section background "${background}"`);
      delete section.dataset.background;
    }
  }

  [...section.classList].forEach((style) => {
    if (style === 'section' || SECTION_STYLES.includes(style)) return;
    warn(`section style "${style}"`);
    section.classList.remove(style);
  });
}

// Page body only: blocks not allowed for the page are removed, unknown variants dropped.
// An unknown template gets ANY_TEMPLATE_BLOCKS, so a typo doesn't wipe the page.
export function checkBlocks(main, template, pathname = window.location.pathname) {
  if (!main) return;
  let allowed = NO_TEMPLATE_BLOCKS;
  if (pathname.endsWith('/header')) allowed = HEADER_PAGE_BLOCKS;
  else if (template) allowed = TEMPLATES[templateName(template)] ?? ANY_TEMPLATE_BLOCKS;
  main.querySelectorAll(':scope > div > div[class]').forEach((block) => {
    const [name, ...variants] = block.classList;
    const variantsAllowed = allowed[name];
    if (!variantsAllowed) {
      warn(`block "${name}"`);
      block.remove();
      return;
    }
    variants.filter((variant) => !variantsAllowed.includes(variant)).forEach((variant) => {
      warn(`${name} variant "${variant}"`);
      block.classList.remove(variant);
    });
  });
}
