import { getConfig } from './ak.js';

// Pre-built UDEX web components, served from this site (no npm, no CDN at runtime).
// Rebuild with tools/udex (see its README) and update the version here.
const UDEX_VERSION = 'v2.64.0';

let ready;

/**
 * Loads a UDEX component bundle, setting theme and language once per page.
 * @param {string} name Bundle name in scripts/vendor/udex/<version>/, e.g. "udex-date-picker"
 */
export default async function loadUdex(name) {
  const base = `${getConfig().codeBase}/scripts/vendor/udex/${UDEX_VERSION}`;
  ready ??= import(`${base}/udex-config.js`).then(({ setTheme, setLanguage }) => {
    setTheme('sap_glow');
    setLanguage(document.documentElement.lang || 'en');
  });
  await ready;
  return import(`${base}/${name}.js`);
}