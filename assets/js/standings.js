// Standings pop-out: shows ranks, labels and chip totals pushed by the host's room tab.
// Nothing here is stored or sent anywhere; names are other participants' input, so render with textContent only.
const heading = document.querySelector('#popout-heading');
const statusLine = document.querySelector('#popout-status');
const list = document.querySelector('#popout-standings');
const formatChips = (chips) => String(Math.round(chips * 100) / 100);
let received = false;
let closedTimer;

const sameKeys = (object, keys) => Object.keys(object).sort().join() === keys;

function isStandings(data) {
  return data?.source === 'planning-poker' && data.type === 'standings' &&
    sameKeys(data, 'rows,source,tickets,type') &&
    Number.isInteger(data.tickets) && data.tickets >= 0 &&
    Array.isArray(data.rows) && data.rows.length <= 200 &&
    data.rows.every((row) => row && sameKeys(row, 'label,rank,total') && Number.isInteger(row.rank) && row.rank > 0 &&
      typeof row.label === 'string' && row.label.length <= 128 &&
      Number.isFinite(row.total) && row.total >= 0);
}

function render({ tickets, rows }) {
  received = true;
  const top = rows[0]?.total || 1;
  list.toggleAttribute('data-dense', rows.length > 16);
  list.replaceChildren(...rows.map(({ rank, label, total }) => {
    const item = document.createElement('li');
    const place = document.createElement('span');
    const name = document.createElement('span');
    const chips = document.createElement('span');
    const stack = document.createElement('span');
    place.className = 'popout-rank';
    place.textContent = `${rank}.`;
    name.className = 'popout-name';
    name.textContent = label;
    name.title = label;
    chips.className = 'popout-total';
    chips.textContent = `${formatChips(total)} chips`;
    stack.className = 'stack';
    stack.setAttribute('aria-hidden', 'true');
    stack.style.width = `${Math.max(0, Math.min(1, total / top)) * 100}%`;
    item.append(place, name, chips, stack);
    return item;
  }));
  statusLine.textContent = `After ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'}`;
}

function watchOpener() {
  if (!window.opener || window.opener.closed) {
    clearInterval(closedTimer);
    heading.textContent = 'Room tab closed — final standings';
    if (!received) statusLine.textContent = 'The room tab closed before any standings arrived.';
  }
}

if (location.protocol === 'file:' || location.origin === 'null') {
  statusLine.textContent = 'This standings tab needs the hosted page or a local server (for example python3 -m http.server). ' +
    'Opened from a file, it cannot receive standings from the room tab.';
} else if (!window.opener) {
  statusLine.textContent = 'Open this tab from the room: as host, record a ticket, then select Open standings tab under Chip standings.';
} else {
  window.addEventListener('message', (event) => {
    if (event.origin !== location.origin || !window.opener || event.source !== window.opener) return;
    if (isStandings(event.data)) render(event.data);
  });
  try {
    window.opener.postMessage({ source: 'planning-poker', type: 'standings-ready' }, location.origin);
  } catch {
    // The opener may be on another page; keep waiting and fall back to the closed-tab state.
  }
  closedTimer = setInterval(watchOpener, 1000);
}
