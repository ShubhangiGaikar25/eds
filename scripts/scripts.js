import { loadArea, setConfig } from './ak.js';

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

// How to decorate an area before loading it
const decorateArea = ({ area = document }) => {
  const eagerLoad = (parent, selector) => {
    const img = parent.querySelector(selector);
    if (!img) return;
    img.removeAttribute('loading');
    img.fetchPriority = 'high';
  };

  eagerLoad(area, 'img');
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
