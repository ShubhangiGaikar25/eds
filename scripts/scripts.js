import { getMetadata, loadArea, setConfig } from './ak.js';

// Satisfies require-trusted-types-for; runs before loadPage reaches any sink.
if (window.trustedTypes?.createPolicy) {
  window.trustedTypes.createPolicy('default', {
    createHTML: (input) => input,
    createScriptURL: (input) => input,
    createScript: (input) => input,
  });
}

const hostnames = ['authorkit.dev'];

const locales = {
  '': { lang: 'en' },
  '/de': { lang: 'de' },
  '/es': { lang: 'es' },
  '/fr': { lang: 'fr' },
  '/hi': { lang: 'hi' },
  '/ja': { lang: 'ja' },
  '/zh': { lang: 'zh' },
};

const linkBlocks = [
  { fragment: '/fragments/' },
  { schedule: '/schedules/' },
  // Only video links become embeds; channel links (e.g. in the footer) stay links
  { youtube: 'youtube.com/watch' },
  { youtube: 'youtube.com/embed/' },
  { youtube: 'youtu.be/' },
  // Links to video files (HLS or mp4) become a video player, e.g. SAP's media library
  { video: '.m3u8' },
  { video: '.mp4' },
];

// Blocks with self-managed styles
const components = ['fragment', 'schedule'];

// Emoji (and the spaces after them) an author may type in front of a line, e.g. "📅 "
const LEADING_EMOJI = /^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u;

// Puts the icon "name" in front of el, replacing any icon or emoji the author typed there
function setLeadingIcon(el, name) {
  el.querySelector(':scope > .icon')?.remove();
  const first = el.firstChild;
  if (first?.nodeType === Node.TEXT_NODE) {
    first.textContent = first.textContent.replace(LEADING_EMOJI, '');
  }
  const icon = document.createElement('span');
  icon.className = `icon icon-${name}`;
  el.prepend(icon);
}

/*
 * Event detail pages (template: event-detail): the icons come from the template, so they
 * always match sap.com and authors only type plain text.
 * - Section 1: the date line gets a calendar, the next line a video icon for online events
 *   ("Online - Live", "Online - On Demand", "Virtual…") or a location pin otherwise.
 * - Section 3 (Take Action): e-mail links get a mail icon, other links a website icon.
 */
function decorateEventDetail() {
  if (getMetadata('template') !== 'event-detail') return;
  const [info, , actions] = document.querySelectorAll('main > div');
  const lines = [...(info?.querySelectorAll(':scope > p') ?? [])]
    .filter((p) => !p.querySelector('a'));
  const [date, place] = lines;
  if (date) setLeadingIcon(date, 'calendar');
  const isOnline = /online|virtual/i.test(place?.textContent ?? '');
  if (place) setLeadingIcon(place, isOnline ? 'video' : 'location');
  actions?.querySelectorAll('li > a').forEach((a) => {
    setLeadingIcon(a, a.href.startsWith('mailto:') ? 'mail' : 'website');
  });
}

// How to decorate an area before loading it
const decorateArea = ({ area = document }) => {
  const eagerLoad = (parent, selector) => {
    const img = parent.querySelector(selector);
    if (!img) return;
    img.removeAttribute('loading');
    img.fetchPriority = 'high';
  };

  eagerLoad(area, 'img');
  if (area === document) decorateEventDetail();
};

// Guard: event and blueprint pages can't turn off or swap the header/footer through metadata
function guardEventPageLayout() {
  const { pathname } = window.location;

  // Match /events/ with optional locale prefix e.g. /de/events/, /fr/events/
  const prefixes = Object.keys(locales).filter(Boolean).join('|');
  const eventPath = new RegExp(`^(?:${prefixes})?/(?:events|blueprints)/[^/]+/`);
  if (!eventPath.test(pathname)) return;

  document.querySelectorAll('meta[name="header"], meta[name="footer"]').forEach((meta) => {
    console.warn(`[Guard] Ignored "${meta.name}: ${meta.content}" on event page ${pathname}`);
    meta.remove();
  });
}

// Run guard immediately before EDS processes meta tags
guardEventPageLayout();

export async function loadPage() {
  setConfig({ hostnames, locales, linkBlocks, components, decorateArea });
  await loadArea();
}
await loadPage();

(function da() {
  const { searchParams } = new URL(window.location.href);
  const hasPreview = searchParams.has('dapreview');
  if (hasPreview) import('../tools/da/da.js').then((mod) => mod.default(loadPage));
  const hasQE = searchParams.has('quick-edit');
  if (hasQE) import('../tools/quick-edit/quick-edit.js').then((mod) => mod.default());
}());
