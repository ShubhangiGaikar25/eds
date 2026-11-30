/*
 * Accordion Block
 * https://www.aem.live/developer/block-collection/accordion
 */

function createItem(labelNodes, body, extraClass) {
  const summary = document.createElement('summary');
  summary.className = 'accordion-item-label';
  summary.append(...labelNodes);

  body.classList.add('accordion-item-body');

  const details = document.createElement('details');
  details.className = 'accordion-item';
  if (extraClass) details.classList.add(extraClass);
  details.append(summary, body);
  return details;
}

/**
 * Agenda variant: headings inside a session (e.g. breakout sessions)
 * become nested accordion items. Each heading takes the content up to the next heading.
 */
function nestSubSessions(body) {
  const isHeading = (node) => ['H3', 'H4'].includes(node?.tagName);
  [...body.querySelectorAll(':scope > h3, :scope > h4')].forEach((heading) => {
    const subBody = document.createElement('div');
    let next = heading.nextElementSibling;
    while (next && !isHeading(next)) {
      const after = next.nextElementSibling;
      subBody.append(next);
      next = after;
    }
    heading.replaceWith(createItem([...heading.childNodes], subBody, 'accordion-sub-item'));
  });
}

export default function init(el) {
  const isAgenda = el.classList.contains('agenda');
  [...el.children].forEach((row) => {
    const [label, body = document.createElement('div')] = row.children;
    if (isAgenda) nestSubSessions(body);
    row.replaceWith(createItem([...label.childNodes], body));
  });
}