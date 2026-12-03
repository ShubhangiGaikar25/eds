/**
 * Builds a real <table> from the block's rows when the author typed the rows straight
 * into the block (e.g. an agenda: "Uhrzeit | Beschreibung"). The first row is the header.
 */
function buildTable(el) {
  const rows = [...el.querySelectorAll(':scope > div')];
  if (!rows.length) return;
  const table = document.createElement('table');
  const thead = document.createElement('thead');
  const tbody = document.createElement('tbody');
  rows.forEach((row, idx) => {
    const tr = document.createElement('tr');
    [...row.children].forEach((cell) => {
      const td = document.createElement(idx === 0 ? 'th' : 'td');
      if (idx === 0) td.scope = 'col';
      td.append(...cell.childNodes);
      tr.append(td);
    });
    (idx === 0 ? thead : tbody).append(tr);
  });
  table.append(thead, tbody);
  el.replaceChildren(table);
}

/**
 * "Table (details)": label | value rows without a header row (e.g. the Event Category,
 * Event Type, Language… list on an event detail page). The first cell of each row is
 * the row's heading, so screen readers read "Language: English".
 */
function buildDetailsTable(el) {
  const rows = [...el.querySelectorAll(':scope > div')];
  if (!rows.length) return;
  const table = document.createElement('table');
  const tbody = document.createElement('tbody');
  rows.forEach((row) => {
    const tr = document.createElement('tr');
    [...row.children].forEach((cell, idx) => {
      const td = document.createElement(idx === 0 ? 'th' : 'td');
      if (idx === 0) td.scope = 'row';
      td.append(...cell.childNodes);
      tr.append(td);
    });
    tbody.append(tr);
  });
  table.append(tbody);
  el.replaceChildren(table);
}

export default function init(el) {
  if (el.classList.contains('details')) {
    buildDetailsTable(el);
    return;
  }
  if (!el.querySelector('table')) buildTable(el);

  const tables = el.querySelectorAll('table');
  for (const table of tables) {
    let thead = table.querySelector('table > thead');
    const rows = [...table.querySelectorAll('tr')];

    if (!thead) {
      thead = document.createElement('thead');
      table.prepend(thead);

      const headingRow = rows.shift();
      if (headingRow) {
        thead.append(headingRow);
        const tds = headingRow.querySelectorAll(':scope > td');
        for (const td of tds) {
          const th = document.createElement('th');
          th.className = td.className;
          th.innerHTML = td.innerHTML;
          td.parentElement.replaceChild(th, td);
        }
      }
    }

    for (const row of rows) {
      row.classList.add('table-content-row');
    }
  }
}
