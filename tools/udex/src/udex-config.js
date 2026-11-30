// Shared UDEX setup: themes + languages (loaded on demand) and the config functions.
// Every component bundle shares this module, so theme and language are set once.
import '@sapudex/web-components/dist/Assets.js';

export { setTheme } from '@ui5/webcomponents-base/dist/config/Theme.js';
export { setLanguage } from '@ui5/webcomponents-base/dist/config/Language.js';