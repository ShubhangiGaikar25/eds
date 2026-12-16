// DA Library options rows (key | blocks | values | type | label) built from the governance
// lists, so the Library offers exactly what event pages accept. Runs in Node and the browser.
import {
  SECTION_BACKGROUNDS, SECTION_SETTINGS, SECTION_STYLES, TEMPLATES,
} from '../../scripts/utils/governance.js';

const COLUMNS = ['key', 'blocks', 'values', 'type', 'label'];

const row = (key, blocks, values, type = 'single') => ({
  key, blocks, values: values.join('|'), type, label: key[0].toUpperCase() + key.slice(1),
});

export default function libraryOptions() {
  return [
    row('background', 'section-metadata', Object.keys(SECTION_BACKGROUNDS)),
    row('style', 'section-metadata', SECTION_STYLES, 'multi'),
    ...Object.entries(SECTION_SETTINGS).map(([key, values]) => row(key, 'section-metadata', values)),
    row('template', 'metadata', Object.keys(TEMPLATES)),
  ];
}

// Same shape as a DA / EDS sheet JSON
export const toSheet = (rows) => ({
  total: rows.length, offset: 0, limit: rows.length, data: rows, ':type': 'sheet',
});

const cell = (value) => (/[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);

export const toCsv = (rows) => `${[COLUMNS, ...rows.map((r) => COLUMNS.map((c) => r[c]))]
  .map((cells) => cells.map(cell).join(','))
  .join('\n')}\n`;
