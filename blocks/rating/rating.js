import { getSvg } from '../../scripts/utils/svg.js';

/*
 * Rating ("Wie bewerten Sie diese Seite?"): question + thumbs down / thumbs up.
 * Authoring: row 1 = question, row 2 = thank-you text.
 * A click only shows the thank-you text. The rating is NOT stored or sent anywhere
 * (SAP's own feedback service isn't connected in the POC).
 */

const LABELS = {
  de: { down: 'Gefällt mir nicht', up: 'Gefällt mir' },
  en: { down: 'Dislike', up: 'Like' },
};

function button(name, label) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `rating-${name}`;
  btn.setAttribute('aria-label', label);
  btn.title = label;
  btn.append(getSvg({ name: name === 'up' ? 'thumbs-up' : 'thumbs-down' }));
  return btn;
}

export default function init(el) {
  const [question, thanks] = [...el.querySelectorAll(':scope > div')]
    .map((row) => row.textContent.trim());
  const text = LABELS[document.documentElement.lang?.slice(0, 2)] || LABELS.en;

  const title = document.createElement('p');
  title.className = 'rating-question';
  title.textContent = question;

  const buttons = document.createElement('div');
  buttons.className = 'rating-buttons';
  buttons.append(button('down', text.down), button('up', text.up));

  const status = document.createElement('p');
  status.className = 'rating-thanks';
  status.setAttribute('role', 'status');

  buttons.addEventListener('click', (e) => {
    if (!e.target.closest('button')) return;
    status.textContent = thanks || '';
    el.classList.add('is-rated');
  });

  el.replaceChildren(title, buttons, status);
}
