import { expect } from '@esm-bundle/chai';
import sinon from 'sinon';
import { checkBlocks, guardTemplate } from '../../scripts/utils/governance.js';

// A page body: one section per block, each block given as its class list ("columns speaker")
const page = (...blocks) => {
  const main = document.createElement('main');
  main.innerHTML = blocks.map((cls) => `<div><div class="${cls}"><div><div>x</div></div></div></div>`).join('');
  return main;
};
const classes = (main) => [...main.querySelectorAll(':scope > div > div')].map((b) => b.className);

describe('governance', () => {
  let warn;
  beforeEach(() => { warn = sinon.stub(console, 'warn'); });
  afterEach(() => warn.restore());

  describe('checkBlocks on header pages', () => {
    it('keeps the Header table on a blueprint header page', () => {
      const main = page('header');
      checkBlocks(main, undefined, '/blueprints/hr-connect/header');
      expect(classes(main)).to.deep.equal(['header']);
      expect(warn.called).to.be.false;
    });

    it('keeps Header and Side Nav on a localized event header page', () => {
      const main = page('header', 'side-nav');
      checkBlocks(main, undefined, '/de/events/sap-now-ai-tour-germany/header');
      expect(classes(main)).to.deep.equal(['header', 'side-nav']);
      expect(warn.called).to.be.false;
    });

    it('removes other blocks from a header page', () => {
      const main = page('header', 'hero');
      checkBlocks(main, undefined, '/blueprints/mid-size/header');
      expect(classes(main)).to.deep.equal(['header']);
      expect(warn.calledOnce).to.be.true;
    });
  });

  describe('guardTemplate', () => {
    afterEach(() => document.head.querySelector('meta[name="template"]')?.remove());

    const setTemplate = (content) => {
      const meta = document.createElement('meta');
      meta.name = 'template';
      meta.content = content;
      document.head.append(meta);
    };

    it('removes an unknown template and returns its name', () => {
      setTemplate('wild');
      expect(guardTemplate()).to.equal('wild');
      expect(document.head.querySelector('meta[name="template"]')).to.be.null;
      expect(warn.calledOnce).to.be.true;
    });

    it('keeps an approved template written with spaces and capitals', () => {
      setTemplate('HR Connect');
      expect(guardTemplate()).to.be.undefined;
      expect(document.head.querySelector('meta[name="template"]').content).to.equal('HR Connect');
      expect(warn.called).to.be.false;
    });
  });

  describe('checkBlocks on event pages', () => {
    it('allows any approved template\'s blocks when the template is unknown', () => {
      const main = page('rating', 'card huge', 'columns location', 'registration', 'table details');
      checkBlocks(main, 'wild', '/events/test-event/');
      expect(classes(main)).to.deep.equal(['card', 'columns location', 'registration', 'table details']);
      expect(warn.calledTwice).to.be.true;
    });

    it('uses the page path when none is passed', () => {
      const main = page('rating', 'card');
      checkBlocks(main);
      expect(classes(main)).to.deep.equal(['card']);
    });

    it('uses the no-template list when there is no template', () => {
      const main = page('rating', 'card huge');
      checkBlocks(main, undefined, '/events/test-event/');
      expect(classes(main)).to.deep.equal(['card']);
      expect(warn.calledTwice).to.be.true;
    });

    it('uses the template list for an approved template', () => {
      const main = page('columns speaker', 'card');
      checkBlocks(main, 'hr-connect', '/blueprints/hr-connect/home');
      expect(classes(main)).to.deep.equal(['columns speaker']);
      expect(warn.calledOnce).to.be.true;
    });
  });
});
