import { expect } from '@esm-bundle/chai';
import sinon from 'sinon';
import { setConfig } from '../../scripts/ak.js';
import {
  ANY_TEMPLATE_BLOCKS, checkBlocks, cleanSection, guardLayoutMeta, guardTemplate, isEventPage,
} from '../../scripts/utils/governance.js';
import initSectionMetadata from '../../blocks/section-metadata/section-metadata.js';

// A page body: one section per block, each block given as its class list ("columns speaker")
const page = (...blocks) => {
  const main = document.createElement('main');
  main.innerHTML = blocks.map((cls) => `<div><div class="${cls}"><div><div>x</div></div></div></div>`).join('');
  return main;
};
const classes = (main) => [...main.querySelectorAll(':scope > div > div')].map((b) => b.className);

// A section as Edge Delivery delivers it: style classes plus data-* settings
const section = (styles = '', data = {}) => {
  const el = document.createElement('div');
  if (styles) el.className = styles;
  Object.assign(el.dataset, data);
  return el;
};

const meta = (name, content) => {
  const el = document.createElement('meta');
  el.name = name;
  el.content = content;
  document.head.append(el);
  return el;
};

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

    const setTemplate = (content) => meta('template', content);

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

  describe('ANY_TEMPLATE_BLOCKS', () => {
    it('combines every approved template with the no-template list', () => {
      expect(ANY_TEMPLATE_BLOCKS.columns).to.have.members(['speaker', 'location']);
      expect(ANY_TEMPLATE_BLOCKS.hero).to.deep.equal(['center']);
      expect(ANY_TEMPLATE_BLOCKS.table).to.deep.equal(['details']);
      expect(ANY_TEMPLATE_BLOCKS).to.include.keys('card', 'registration', 'sponsors', 'date-picker');
      expect(ANY_TEMPLATE_BLOCKS).to.not.have.any.keys('header', 'side-nav', 'rating');
    });
  });

  describe('isEventPage', () => {
    const locales = { '': { lang: 'en' }, '/de': { lang: 'de' } };

    it('matches event and blueprint pages, with or without a configured language', () => {
      expect(isEventPage('/events/test-event/', locales)).to.be.true;
      expect(isEventPage('/de/events/sap-now-ai-tour-germany/home', locales)).to.be.true;
      expect(isEventPage('/blueprints/hr-connect/home', locales)).to.be.true;
    });

    it('does not match other pages', () => {
      expect(isEventPage('/drafts/events/test-event/', locales)).to.be.false;
      expect(isEventPage('/xx/events/test-event/', locales)).to.be.false;
      expect(isEventPage('/events/', locales)).to.be.false;
      expect(isEventPage('/index', locales)).to.be.false;
    });
  });

  describe('guardLayoutMeta', () => {
    it('removes header and footer metadata whatever the value, and nothing else', () => {
      const added = [meta('header', 'off'), meta('footer', '/fragments/other'), meta('description', 'Event')];
      guardLayoutMeta();
      expect(document.head.querySelector('meta[name="header"]')).to.be.null;
      expect(document.head.querySelector('meta[name="footer"]')).to.be.null;
      expect(document.head.querySelector('meta[name="description"]').content).to.equal('Event');
      expect(warn.calledTwice).to.be.true;
      added.forEach((el) => el.remove());
    });
  });

  describe('cleanSection: settings', () => {
    it('keeps and normalises approved values', () => {
      const el = section('', {
        grid: ' 3 ', spacing: 'XXL', gap: 's', container: '4', layout: 'Bento',
      });
      cleanSection(el);
      expect({ ...el.dataset }).to.deep.equal({
        grid: '3', spacing: 'xxl', gap: 's', container: '4', layout: 'bento',
      });
      expect(warn.called).to.be.false;
    });

    it('removes values that are not approved, one warning each', () => {
      const el = section('', {
        grid: '7', gap: 'huge', spacing: '10px', container: '12', layout: 'masonry',
      });
      cleanSection(el);
      expect({ ...el.dataset }).to.deep.equal({});
      expect(warn.callCount).to.equal(5);
    });
  });

  describe('cleanSection: backgrounds', () => {
    it('turns each background name into its UDEX token', () => {
      const tokens = {
        grey: '--udexColorGrey1', 'light-blue': '--udexColorBlue1', navy: '--udexColorBlue11', DARK: '--udexColorGrey11',
      };
      Object.entries(tokens).forEach(([name, token]) => {
        const el = section('', { background: name });
        cleanSection(el);
        expect(el.dataset.background).to.equal(`var(${token})`);
      });
      expect(warn.called).to.be.false;
    });

    it('removes colours and colour tokens', () => {
      ['hotpink', '#ff00aa', 'color-token-blue'].forEach((value) => {
        const el = section('', { background: value });
        cleanSection(el);
        expect(el.dataset.background).to.be.undefined;
      });
      expect(warn.callCount).to.equal(3);
    });

    it('keeps images from this site only', () => {
      const own = [
        `${window.location.origin}/media_1.jpg`,
        'https://main--eds--shubhangigaikar25.aem.page/media_2.png',
        'https://content.da.live/shubhangigaikar25/eds/events/hero.jpg',
      ];
      own.forEach((url) => {
        const el = section('', { background: url });
        cleanSection(el);
        expect(el.dataset.background).to.equal(url);
      });
      ['https://example.com/hero.jpg', 'http://'].forEach((url) => {
        const el = section('', { background: url });
        cleanSection(el);
        expect(el.dataset.background).to.be.undefined;
      });
      expect(warn.callCount).to.equal(2);
    });
  });

  describe('cleanSection: styles and other settings', () => {
    it('keeps approved styles and the section class, removes others', () => {
      const el = section('section center container fancy');
      cleanSection(el);
      expect([...el.classList]).to.deep.equal(['section', 'center', 'container']);
      expect(warn.calledOnce).to.be.true;
    });

    it('leaves settings it does not govern alone (jump links use id and nav-label)', () => {
      const el = section('', {
        id: 'agenda', navLabel: 'Agenda', status: 'decorated', meta: '1',
      });
      cleanSection(el);
      expect({ ...el.dataset }).to.deep.equal({
        id: 'agenda', navLabel: 'Agenda', status: 'decorated', meta: '1',
      });
      expect(warn.called).to.be.false;
    });
  });

  describe('section-metadata (every area, fragments included)', () => {
    const originalUrl = window.location.href;
    let log;
    beforeEach(() => {
      log = sinon.spy();
      setConfig({
        hostnames: [], locales: { '': {}, '/de': {} }, linkBlocks: [], log,
      });
    });
    afterEach(() => window.history.pushState({}, '', originalUrl));

    it('cleans a detached (fragment) section on an event page, with console.warn only', async () => {
      window.history.pushState({}, '', '/de/events/test-event/');
      const el = section('section sparkle', { background: 'hotpink', grid: '3' });
      await initSectionMetadata(el);
      expect(el.style.backgroundColor).to.equal('');
      expect([...el.classList]).to.deep.equal(['section', 'grid', 'grid-3']);
      expect(warn.calledTwice).to.be.true;
      warn.getCalls().forEach((call) => {
        expect(call.args[0]).to.match(/^\[Guard\] Ignored .* on event page \/de\/events\/test-event\/$/);
      });
      expect(log.called).to.be.false;
    });

    it('leaves sections alone on other pages', async () => {
      window.history.pushState({}, '', '/about/');
      const el = section('section sparkle', { background: 'hotpink' });
      await initSectionMetadata(el);
      expect(el.style.backgroundColor).to.equal('hotpink');
      expect(el.classList.contains('sparkle')).to.be.true;
      expect(warn.called).to.be.false;
      expect(log.called).to.be.false;
    });
  });
});
