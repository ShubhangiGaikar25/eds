// Writes library-options.json and .csv from the governance lists.
// --check: write nothing, exit 1 if the committed files are out of date.
import { readFile, writeFile } from 'node:fs/promises';
import libraryOptions, { toCsv, toSheet } from './library-options.js';

const rows = libraryOptions();
const files = {
  'library-options.json': `${JSON.stringify(toSheet(rows), null, 2)}\n`,
  'library-options.csv': toCsv(rows),
};
const check = process.argv.includes('--check');

for (const [name, content] of Object.entries(files)) {
  const url = new URL(name, import.meta.url);
  if (check) {
    const current = await readFile(url, 'utf8').catch(() => '');
    if (current !== content) {
      console.error(`tools/governance/${name} is out of date: run npm run governance:export`);
      process.exitCode = 1;
    }
  } else {
    await writeFile(url, content);
    console.log(`Wrote tools/governance/${name}`);
  }
}
