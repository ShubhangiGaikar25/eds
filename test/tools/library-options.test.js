import { expect } from '@esm-bundle/chai';
import libraryOptions, { toCsv } from '../../tools/governance/library-options.js';

const read = async (name) => {
  const resp = await fetch(new URL(`../../tools/governance/${name}`, import.meta.url));
  return resp.text();
};

// Fails when the governance lists change without "npm run governance:export"
describe('DA Library options export', () => {
  it('library-options.json matches the governance lists', async () => {
    const sheet = JSON.parse(await read('library-options.json'));
    expect(sheet.data).to.deep.equal(libraryOptions());
    expect(sheet.total).to.equal(sheet.data.length);
  });

  it('library-options.csv matches the governance lists', async () => {
    expect(await read('library-options.csv')).to.equal(toCsv(libraryOptions()));
  });

  it('offers every approved section setting and template', () => {
    const rows = Object.fromEntries(libraryOptions().map((r) => [r.key, r]));
    expect(rows.grid.values).to.equal('0|2|3|4');
    expect(rows.background.values).to.equal('grey|light-blue|navy|dark');
    expect(rows.style.type).to.equal('multi');
    expect(rows.template.blocks).to.equal('metadata');
    expect(rows).to.not.have.any.keys('header', 'footer');
  });
});
