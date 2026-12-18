const form = document.querySelector('#session-form');
const fields = document.querySelector('#session-fields');
const nameInput = document.querySelector('#display-name');
const roleInput = document.querySelector('#participant-role');
const joinButton = document.querySelector('#join-button');
const status = document.querySelector('#connection-status');
const joinError = document.querySelector('#join-error');
const roomPanel = document.querySelector('#room-panel');
const roomHeading = document.querySelector('#room-heading');
const inviteLink = document.querySelector('#invite-link');
const ownRole = document.querySelector('#own-role');
const participants = document.querySelector('#participants');
const copyStatus = document.querySelector('#copy-status');
const ticketContext = document.querySelector('#ticket-context');
const voteDeck = document.querySelector('#vote-deck');
const voteCards = document.querySelector('#vote-cards');
const roundStatus = document.querySelector('#round-status');
const roundError = document.querySelector('#round-error');
const roundControls = document.querySelector('#round-controls');
const revealVotes = document.querySelector('#reveal-votes');
const resetRound = document.querySelector('#reset-round');
const roundResults = document.querySelector('#round-results');
const tally = document.querySelector('#tally');
const revealHint = document.querySelector('#reveal-hint');
const resultsList = document.querySelector('#results-list');
const page = document.querySelector('main');
const pokerTable = document.querySelector('#poker-table');
const tableStage = document.querySelector('#table-stage');
const pot = document.querySelector('#pot');
const seats = document.querySelector('#seats');
const chips = document.querySelector('#chips');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const avatars = [
  ['dice', 'Lucky dice'], ['cherry', 'Cherry pair'], ['seven', 'Neon seven'], ['hat', 'High roller hat'],
  ['wheel', 'Roulette wheel'], ['feather', 'Showgirl feather'], ['horseshoe', 'Lucky horseshoe'], ['star', 'Marquee star'],
];
const spinBase = 1500;
const spinStagger = 120;
const spinLength = spinBase + spinStagger * 7;
let audio;

// Hash the server-issued user id so every browser shows the same random avatar for a participant.
function avatarFor(id) {
  let hash = 2166136261;
  for (const char of id) hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
  return avatars[(hash >>> 0) % avatars.length];
}

function playRevealSound() {
  try {
    // A context the browser has not unlocked stays silent rather than playing late.
    if (!audio || audio.state !== 'running') {
      audio?.resume().catch(() => {});
      return;
    }
    const start = audio.currentTime + .05;
    const tone = (frequency, at, length, type, volume) => {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(volume, at);
      gain.gain.exponentialRampToValueAtTime(.0001, at + length);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(at);
      oscillator.stop(at + length);
    };
    for (let i = 0; i < 15; i++) tone(520 + (i % 3) * 130, start + i * .09, .05, 'square', .04);
    tone(880, start + 1.4, 1, 'sine', .2);
    tone(1320, start + 1.5, 1, 'sine', .14);
  } catch {
    // Sound is decorative; the reveal works without it.
  }
}

function flyChip(id) {
  const seat = [...seats.children].find((element) => element.dataset.id === id);
  if (!seat || reduceMotion.matches) return;
  const chip = document.createElement('span');
  chip.className = 'chip';
  chips.append(chip);
  // Grid-mode seats are static, so start from their laid-out centre instead of the oval position.
  const from = getComputedStyle(seat).position === 'static' ?
    { left: `${seat.offsetLeft + seat.offsetWidth / 2}px`, top: `${seat.offsetTop + seat.offsetHeight / 2}px` } :
    { left: seat.style.left, top: seat.style.top };
  chip.animate([
    from,
    { left: '50%', top: '50%', opacity: .3 },
  ], { duration: 700, easing: 'cubic-bezier(.3, .7, .4, 1)', fill: 'forwards' })
    .finished.finally(() => chip.remove());
}

function roleBadges(you, host, className) {
  if (!you && !host) return undefined;
  const badges = document.createElement('span');
  badges.className = className;
  for (const [show, text, extra] of [[you, 'You', ''], [host, 'Host', ' host']]) {
    if (!show) continue;
    if (badges.childNodes.length) badges.append(' ');
    const badge = document.createElement('span');
    badge.className = `badge${extra}`;
    badge.textContent = text;
    badges.append(badge);
  }
  return badges;
}

function renderTable(entries, revealed, userId, revealedAt) {
  const own = Math.max(0, entries.findIndex(({ user }) => user.id === userId));
  const voted = entries.filter(({ user }) => user.hasVoted).length;
  const elapsed = performance.now() - revealedAt;
  const spinning = revealed && !reduceMotion.matches && elapsed < spinLength;
  pokerTable.classList.toggle('dim', !revealed);
  pokerTable.classList.toggle('spinning', spinning);
  pokerTable.dataset.size = entries.length > 12 ? 'grid' : entries.length > 8 ? 'medium' : '';
  tableStage.textContent = revealed ? 'Votes revealed' : `Voting · ${voted} of ${entries.length} in`;
  pot.textContent = revealed ? (spinning ? 'Cards up!' : 'Votes revealed') :
    `Pot: ${voted} ${voted === 1 ? 'chip' : 'chips'}`;
  seats.replaceChildren(...entries.map(({ user, label, score, you, host }, index) => {
    // Seat the current user at the bottom of the table and everyone else around the oval.
    const angle = Math.PI / 2 + (index - own) * 2 * Math.PI / entries.length;
    const seat = document.createElement('div');
    seat.className = 'seat';
    seat.classList.toggle('you', you);
    seat.dataset.id = user.id;
    seat.style.left = `${50 + 50 * Math.cos(angle)}%`;
    seat.style.top = `${50 + 50 * Math.sin(angle)}%`;
    const [avatarId, avatarName] = avatarFor(user.id);
    seat.title = `${label}${you ? ' (you)' : ''}${host ? ' (host)' : ''}, ${avatarName}`;
    const avatar = document.createElement('span');
    avatar.className = 'avatar';
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', `#avatar-${avatarId}`);
    icon.append(use);
    avatar.append(icon);
    const name = document.createElement('span');
    name.className = 'seat-name';
    name.textContent = label;
    const state = document.createElement('span');
    state.className = 'seat-state';
    if (!revealed) {
      seat.classList.toggle('voted', user.hasVoted);
      state.textContent = user.hasVoted ? 'Voted' : 'Thinking';
    } else if (score === undefined) {
      state.textContent = 'No vote';
    } else {
      state.classList.add('score');
      const duration = spinBase + spinStagger * (index % 8);
      if (spinning && elapsed < duration) {
        // The final score is first in the strip, so it shows if the animation is skipped.
        const values = [score, ...Array.from({ length: 12 }, (_, step) => fibonacci[(step * 7 + index * 3) % fibonacci.length])];
        const reel = document.createElement('span');
        reel.className = 'reel';
        const strip = document.createElement('span');
        strip.className = 'strip';
        strip.style.setProperty('--steps', values.length - 1);
        strip.style.animationDuration = `${duration}ms`;
        strip.style.animationDelay = `${-elapsed}ms`;
        strip.append(...values.map((value) => {
          const item = document.createElement('span');
          item.textContent = value;
          return item;
        }));
        reel.append(strip);
        state.append(reel);
      } else {
        state.textContent = score;
      }
    }
    const badges = roleBadges(you, host, 'seat-badges');
    seat.append(...[avatar, name, badges, state].filter(Boolean));
    return seat;
  }));
}

const fibonacci = ['0', '1', '2', '3', '5', '8', '13', '21', '34', '55', '89'];
const cards = fibonacci.map((value) => {
  const card = document.createElement('button');
  card.type = 'button';
  card.textContent = value;
  card.dataset.vote = value;
  card.setAttribute('aria-pressed', 'false');
  return card;
});
voteCards.replaceChildren(...cards);
const recordForm = document.querySelector('#record-form');
const recordButton = recordForm.querySelector('button[type="submit"]');
const ticketIdInput = document.querySelector('#ticket-id');
const rationaleInput = document.querySelector('#rationale');
const notesInput = document.querySelector('#dev-qa-notes');
const recordStatus = document.querySelector('#record-status');
const recordedResults = document.querySelector('#recorded-results');
const resultsSummary = document.querySelector('#results-summary');
const copyResultsStatus = document.querySelector('#copy-results-status');
document.querySelector('#final-cards').replaceChildren(...fibonacci.map((value) => {
  const label = document.createElement('label');
  const radio = document.createElement('input');
  radio.type = 'radio';
  radio.name = 'final-estimate';
  radio.value = value;
  radio.required = true;
  const face = document.createElement('span');
  face.textContent = value;
  label.append(radio, face);
  return label;
}));
// Results stay in this tab's memory for the current session only and are never sent to the room.
const recordedTickets = new Map();
const chipPot = 100;
const chipStandings = document.querySelector('#chip-standings');
const standingsList = document.querySelector('#standings');
const standingsSummary = document.querySelector('#standings-summary');
const copyStandingsStatus = document.querySelector('#copy-standings-status');
// Revealed votes are kept until the next round, so a voter who leaves before scoring still counts.
let revealedVotes = new Map();
// Keyed by room participant ID, never display name: a rejoin is a new entry with its own stack.
const players = new Map();
const ticketAwards = new Map();
const formatChips = (chips) => String(Math.round(chips * 100) / 100);

function playerLabels() {
  const names = new Map();
  for (const name of players.values()) names.set(name, (names.get(name) ?? 0) + 1);
  const duplicates = new Map();
  return new Map([...players].map(([id, name]) => {
    if (names.get(name) === 1) return [id, name];
    const number = (duplicates.get(name) ?? 0) + 1;
    duplicates.set(name, number);
    return [id, `${name} #${number}`];
  }));
}

function renderStandings() {
  const totals = new Map([...players.keys()].map((id) => [id, 0]));
  for (const award of ticketAwards.values()) {
    for (const [id, chips] of award) totals.set(id, totals.get(id) + chips);
  }
  const rows = [...playerLabels()].map(([id, label]) => ({ label, total: Math.round(totals.get(id) * 100) / 100 }))
    .sort((a, b) => b.total - a.total);
  const top = rows[0]?.total || 1;
  let rank = 0;
  rows.forEach((row, index) => {
    if (index === 0 || row.total !== rows[index - 1].total) rank = index + 1;
    row.rank = rank;
  });

  standingsList.replaceChildren(...rows.map(({ rank, label, total }) => {
    const item = document.createElement('li');
    const position = document.createElement('span');
    const name = document.createElement('span');
    const chips = document.createElement('span');
    const stack = document.createElement('span');
    position.className = 'rank';
    position.textContent = `${rank}.`;
    name.className = 'standing-name';
    name.textContent = label;
    chips.className = 'standing-chips';
    chips.textContent = `${formatChips(total)} chips`;
    stack.className = 'stack';
    stack.setAttribute('aria-hidden', 'true');
    stack.style.width = `${total / top * 100}%`;
    item.append(position, name, chips, stack);
    return item;
  }));
  standingsSummary.value = [
    `Chip standings after ${ticketAwards.size} ${ticketAwards.size === 1 ? 'ticket' : 'tickets'}`,
    ...rows.map(({ rank, label, total }) => `${rank}. ${label}: ${formatChips(total)} chips`),
  ].join('\n');
  chipStandings.hidden = false;
  copyStandingsStatus.textContent = '';
  publishStandings(rows, ticketAwards.size);
}
const startUrl = new URL(window.location.href);
const roomParams = startUrl.searchParams.getAll('room');
let roomId = roomParams[0];
startUrl.search = '';
startUrl.hash = '';

if (roomParams.length) {
  if (roomParams.length !== 1 || roomId.length > 128 || !/^[a-z0-9]{4,32}(-[a-z0-9]{4,32})*$/.test(roomId)) {
    form.hidden = true;
    joinError.textContent = 'This room link is invalid. Ask for a new link or start your own session.';
    const startOver = document.querySelector('#start-over');
    startOver.href = startUrl.href;
    startOver.hidden = false;
  } else {
    document.querySelector('#headline').textContent = 'Join the session';
    document.querySelector('#session-intro').textContent = 'Enter your name and role to join the shared room.';
    joinButton.textContent = 'Join session';
  }
}

for (const input of [nameInput, roleInput]) {
  input.addEventListener('input', () => input.setCustomValidity(''));
}

document.querySelector('#copy-link').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(inviteLink.value);
    copyStatus.textContent = 'Room link copied.';
  } catch {
    inviteLink.select();
    copyStatus.textContent = 'Could not copy automatically. Copy the selected link to share it.';
  }
});

// Byte-mode QR encoder at error correction level M, built from ISO/IEC 18004 so the link never leaves the page.
function qrMatrix(text) {
  const eccPerBlock = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26,
    28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
  const blockCount = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21,
    23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];
  const bytes = new TextEncoder().encode(text);
  const rawModules = (ver) => {
    let modules = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      const align = Math.floor(ver / 7) + 2;
      modules -= (25 * align - 10) * align - 55;
      if (ver >= 7) modules -= 36;
    }
    return modules;
  };
  const dataCapacity = (ver) => Math.floor(rawModules(ver) / 8) - eccPerBlock[ver] * blockCount[ver];

  let version = 1;
  while (4 + (version < 10 ? 8 : 16) + bytes.length * 8 > dataCapacity(version) * 8) {
    if (++version > 40) throw new RangeError('Text is too long for a QR code.');
  }

  const bits = [];
  const put = (value, length) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  put(4, 4);
  put(bytes.length, version < 10 ? 8 : 16);
  for (const byte of bytes) put(byte, 8);
  const capacityBits = dataCapacity(version) * 8;
  put(0, Math.min(4, capacityBits - bits.length));
  put(0, (8 - bits.length % 8) % 8);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((byte, bit) => byte << 1 | bit, 0));
  for (let pad = 0xec; data.length < capacityBits / 8; pad ^= 0xec ^ 0x11) data.push(pad);

  const gfMultiply = (x, y) => {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z;
  };
  const eccLength = eccPerBlock[version];
  const divisor = new Array(eccLength).fill(0);
  divisor[eccLength - 1] = 1;
  for (let i = 0, root = 1; i < eccLength; i++, root = gfMultiply(root, 2)) {
    for (let j = 0; j < eccLength; j++) {
      divisor[j] = gfMultiply(divisor[j], root);
      if (j + 1 < eccLength) divisor[j] ^= divisor[j + 1];
    }
  }
  const remainder = (block) => {
    const result = new Array(eccLength).fill(0);
    for (const byte of block) {
      const factor = byte ^ result.shift();
      result.push(0);
      divisor.forEach((coefficient, i) => { result[i] ^= gfMultiply(coefficient, factor); });
    }
    return result;
  };

  const blocks = blockCount[version];
  const rawCodewords = Math.floor(rawModules(version) / 8);
  const shortBlocks = blocks - rawCodewords % blocks;
  const shortLength = Math.floor(rawCodewords / blocks);
  const split = [];
  for (let i = 0, offset = 0; i < blocks; i++) {
    const block = data.slice(offset, offset + shortLength - eccLength + (i < shortBlocks ? 0 : 1));
    offset += block.length;
    const ecc = remainder(block);
    if (i < shortBlocks) block.push(0);
    split.push(block.concat(ecc));
  }
  const codewords = [];
  for (let i = 0; i < split[0].length; i++) {
    split.forEach((block, j) => {
      if (i !== shortLength - eccLength || j >= shortBlocks) codewords.push(block[i]);
    });
  }

  const size = version * 4 + 17;
  const modules = Array.from({ length: size }, () => new Array(size).fill(false));
  const reserved = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (x, y, dark) => {
    modules[y][x] = dark;
    reserved[y][x] = true;
  };
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        const ring = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, ring !== 2 && ring !== 4);
      }
    }
  }
  if (version > 1) {
    const count = Math.floor(version / 7) + 2;
    const step = version === 32 ? 26 : Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2;
    const positions = [6];
    for (let pos = size - 7; positions.length < count; pos -= step) positions.splice(1, 0, pos);
    positions.forEach((cx, i) => positions.forEach((cy, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === count - 1) || (i === count - 1 && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }
    }));
  }
  const drawFormat = (mask) => {
    const value = mask;
    let rem = value;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const format = (value << 10 | rem) ^ 0x5412;
    const bit = (i) => ((format >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  };
  drawFormat(0);
  if (version >= 7) {
    let rem = version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const versionBits = version << 12 | rem;
    for (let i = 0; i < 18; i++) {
      const dark = ((versionBits >>> i) & 1) === 1;
      const a = size - 11 + i % 3;
      const b = Math.floor(i / 3);
      set(a, b, dark);
      set(b, a, dark);
    }
  }

  for (let right = size - 1, i = 0; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
        if (!reserved[y][x] && i < codewords.length * 8) {
          modules[y][x] = ((codewords[i >>> 3] >>> (7 - (i & 7))) & 1) === 1;
          i++;
        }
      }
    }
  }

  const maskTests = [
    (x, y) => (x + y) % 2 === 0,
    (x, y) => y % 2 === 0,
    (x) => x % 3 === 0,
    (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => x * y % 2 + x * y % 3 === 0,
    (x, y) => (x * y % 2 + x * y % 3) % 2 === 0,
    (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0,
  ];
  const applyMask = (mask) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (!reserved[y][x] && maskTests[mask](x, y)) modules[y][x] = !modules[y][x];
      }
    }
  };
  const finderLike = [[1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1]];
  const penalty = () => {
    let score = 0;
    let dark = 0;
    const read = [(a, b) => modules[a][b], (a, b) => modules[b][a]];
    for (const at of read) {
      for (let a = 0; a < size; a++) {
        let run = 1;
        for (let b = 0; b < size; b++) {
          if (b > 0 && at(a, b) === at(a, b - 1)) {
            run++;
            if (run === 5) score += 3;
            else if (run > 5) score++;
          } else {
            run = 1;
          }
          if (b <= size - 11 && finderLike.some((pattern) => pattern.every((bit, k) => at(a, b + k) === (bit === 1)))) {
            score += 40;
          }
        }
      }
    }
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (modules[y][x]) dark++;
        if (x < size - 1 && y < size - 1 && modules[y][x] === modules[y][x + 1] &&
            modules[y][x] === modules[y + 1][x] && modules[y][x] === modules[y + 1][x + 1]) score += 3;
      }
    }
    const total = size * size;
    return score + Math.max(0, Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
  };
  let bestMask = 0;
  let bestScore = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    applyMask(mask);
    drawFormat(mask);
    const score = penalty();
    if (score < bestScore) {
      bestMask = mask;
      bestScore = score;
    }
    applyMask(mask);
  }
  applyMask(bestMask);
  drawFormat(bestMask);
  return modules;
}

function qrSvg(text, label) {
  const modules = qrMatrix(text);
  const quiet = 4;
  const span = modules.length + quiet * 2;
  const svgNs = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNs, 'svg');
  svg.setAttribute('viewBox', `0 0 ${span} ${span}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', label);
  const background = document.createElementNS(svgNs, 'rect');
  background.setAttribute('width', span);
  background.setAttribute('height', span);
  background.setAttribute('fill', '#ffffff');
  const path = document.createElementNS(svgNs, 'path');
  let d = '';
  modules.forEach((row, y) => row.forEach((dark, x) => {
    if (dark) d += `M${x + quiet} ${y + quiet}h1v1h-1z`;
  }));
  path.setAttribute('d', d);
  path.setAttribute('fill', '#000000');
  svg.append(background, path);
  return svg;
}

const toggleQr = document.querySelector('#toggle-qr');
const roomQr = document.querySelector('#room-qr');
const roomQrCode = document.querySelector('#room-qr-code');

function showRoomQr(show) {
  if (show) {
    try {
      roomQrCode.replaceChildren(qrSvg(inviteLink.value, `QR code for the room link ${inviteLink.value}`));
    } catch {
      roomQrCode.replaceChildren();
      copyStatus.textContent = 'Could not create a QR code for this link. Share the room link instead.';
      show = false;
    }
  } else {
    roomQrCode.replaceChildren();
  }
  roomQr.hidden = !show;
  toggleQr.setAttribute('aria-expanded', String(show));
  toggleQr.textContent = show ? 'Hide QR code' : 'Show QR code';
}

toggleQr.addEventListener('click', () => showRoomQr(roomQr.hidden));

ticketIdInput.addEventListener('input', () => ticketIdInput.setCustomValidity(''));

recordForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const ticket = ticketIdInput.value.trim();
  ticketIdInput.setCustomValidity(ticket ? '' : 'Enter the ticket identifier.');
  if (!recordForm.reportValidity()) return;

  const estimate = recordForm.elements['final-estimate'].value;
  const key = ticket.toLowerCase();
  const updated = recordedTickets.has(key);
  recordedTickets.set(key, {
    ticket,
    estimate,
    rationale: rationaleInput.value.trim(),
    notes: notesInput.value.trim(),
  });
  resultsSummary.value = [...recordedTickets.values()].map(({ ticket, estimate, rationale, notes }) => [
    `${ticket}: ${estimate}`,
    rationale && `Rationale: ${rationale}`,
    notes && `Development/QA notes: ${notes}`,
  ].filter(Boolean).join('\n')).join('\n\n');
  resultsList.replaceChildren(...[...recordedTickets.values()].map(({ ticket, estimate, rationale, notes }) => {
    const item = document.createElement('li');
    const name = document.createElement('strong');
    name.className = 'result-ticket';
    name.textContent = ticket;
    const score = document.createElement('span');
    score.className = 'result-score';
    score.textContent = estimate;
    item.append(name, score);
    for (const text of [rationale && `Rationale: ${rationale}`, notes && `Dev/QA: ${notes}`]) {
      if (!text) continue;
      const note = document.createElement('p');
      note.className = 'result-note';
      note.textContent = text;
      note.title = text;
      item.append(note);
    }
    return item;
  }));
  recordedResults.hidden = false;
  copyResultsStatus.textContent = '';

  const matched = [...revealedVotes].filter(([, { vote }]) => vote === estimate);
  const share = chipPot / matched.length;
  const rescored = ticketAwards.has(key);
  for (const [id, { name }] of revealedVotes) {
    if (!players.has(id)) players.set(id, name);
  }
  ticketAwards.set(key, new Map(matched.map(([id]) => [id, share])));
  renderStandings();
  const labels = playerLabels();
  const chipNote = matched.length ?
    `${formatChips(share)} chips ${matched.length > 1 ? 'each ' : ''}to ` +
      `${matched.map(([id]) => labels.get(id)).join(', ')}.` :
    'Nobody matched, so no chips this time.';

  recordStatus.textContent = `${ticket} ${updated ? 'updated' : 'recorded'} as ${estimate}. ` +
    `${chipNote}${rescored ? ' Earlier award replaced.' : ''} Confirm it aloud, then share the summary.`;
  recordButton.classList.remove('btn-primary');
  resetRound.classList.add('btn-primary');
});

document.querySelector('#copy-standings').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(standingsSummary.value);
    copyStandingsStatus.textContent = 'Standings copied.';
  } catch {
    standingsSummary.closest('details').open = true;
    standingsSummary.select();
    copyStandingsStatus.textContent = 'Could not copy automatically. Copy the selected standings.';
  }
});

document.querySelector('#copy-results').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(resultsSummary.value);
    copyResultsStatus.textContent = 'Results copied.';
  } catch {
    resultsSummary.closest('details').open = true;
    resultsSummary.select();
    copyResultsStatus.textContent = 'Could not copy automatically. Copy the selected results.';
  }
});

let activeRound;

voteCards.addEventListener('click', (event) => {
  const value = event.target.closest('button')?.dataset.vote;
  if (value !== undefined) activeRound?.send({ type: 'vote', value });
});
revealVotes.addEventListener('click', () => activeRound?.send({ type: 'reveal' }));
resetRound.addEventListener('click', () => activeRound?.send({ type: 'reset' }));

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (fields.disabled) return;

  joinError.textContent = '';
  const name = nameInput.value.trim();
  const role = roleInput.value.trim();
  nameInput.setCustomValidity(!name ? 'Enter your display name.' :
    name.length > 32 ? 'Use 32 characters or fewer for your display name.' : '');
  roleInput.setCustomValidity(role ? '' : 'Enter your role.');
  if (!form.reportValidity()) return;

  if (!roomId) {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    roomId = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  try {
    // Created during the join click so browsers allow the reveal sound later.
    audio ??= new AudioContext();
  } catch {
    audio = undefined;
  }

  const endpoint = new URL('wss://planning-poker-backend-ymq7.onrender.com/ws');
  endpoint.search = new URLSearchParams({ room: roomId, name });

  fields.disabled = true;
  status.textContent = 'Connecting to the room…';
  let socket;
  let timeout;
  let userId;
  let joined = false;
  let failed = false;
  let snapshot;
  let selection;
  let previousSelection;
  let pendingAction;
  let revealedAt = -Infinity;
  // A rejoin may land in a different round, so earlier captured votes no longer apply.
  revealedVotes = new Map();

  function fail(message) {
    if (failed) return;
    failed = true;
    clearTimeout(timeout);
    socket?.close();
    activeRound = undefined;
    page.classList.remove('in-room');
    chips.replaceChildren();
    status.textContent = '';
    roomPanel.hidden = true;
    form.hidden = false;
    fields.disabled = false;
    joinButton.textContent = 'Try again';
    joinError.textContent = message;
    joinButton.focus();
  }

  function canReveal() {
    return snapshot.hostId === userId && !snapshot.revealed &&
      snapshot.users.length > 0 && snapshot.users.every((user) => user.hasVoted);
  }

  function renderRound() {
    const { users, hostId, revealed, votes } = snapshot;
    const isHost = hostId === userId;
    const names = new Map();
    const counts = new Map();
    for (const { name } of users) names.set(name, (names.get(name) ?? 0) + 1);
    const duplicates = new Map();
    const entries = users.map((user) => {
      const { id, name } = user;
      let label = name;
      if (names.get(name) > 1) {
        const number = (duplicates.get(name) ?? 0) + 1;
        duplicates.set(name, number);
        label += ` #${number}`;
      }
      const score = revealed && Object.hasOwn(votes, id) ? votes[id] : undefined;
      if (score !== undefined) counts.set(score, (counts.get(score) ?? 0) + 1);
      return { user, label, score, you: id === userId, host: id === hostId };
    });
    participants.replaceChildren(...entries.map(({ user, label, score, you, host }) => {
      const item = document.createElement('li');
      item.classList.toggle('voted', !revealed && user.hasVoted);
      item.classList.toggle('scored', revealed && score !== undefined);
      const name = document.createElement('span');
      name.className = 'roster-name';
      name.textContent = label;
      const separator = document.createElement('span');
      separator.className = 'visually-hidden';
      separator.textContent = ': ';
      const state = document.createElement('span');
      state.className = 'roster-state';
      state.textContent = revealed ? score ?? 'No vote' : user.hasVoted ? 'Voted' : 'Thinking';
      item.append(...[name, roleBadges(you, host, 'roster-badges'), separator, state].filter(Boolean));
      return item;
    }));
    renderTable(entries, revealed, userId, revealedAt);
    const voted = users.filter((user) => user.hasVoted).length;

    ticketContext.hidden = !isHost;
    voteDeck.disabled = revealed || Boolean(pendingAction);
    for (const card of cards) {
      card.setAttribute('aria-pressed', String(card.dataset.vote === selection));
    }
    roundControls.hidden = !isHost;
    revealVotes.hidden = revealed;
    revealVotes.disabled = !canReveal() || Boolean(pendingAction);
    resetRound.hidden = !revealed;
    resetRound.disabled = Boolean(pendingAction);
    roundResults.hidden = !revealed;
    recordForm.hidden = !isHost || !revealed;
    page.classList.toggle('has-side', isHost || !recordedResults.hidden);
    if (!revealed) {
      recordButton.classList.add('btn-primary');
      resetRound.classList.remove('btn-primary');
    }
    roundStatus.textContent = revealed ? 'Votes revealed. Voting is locked until the next round.' :
      `${selection ? `Your vote: ${selection} · hidden until reveal` : 'Pick a card to vote'} · ${voted} of ${users.length} in.`;
    const waiting = users.length - voted;
    revealHint.textContent = revealed ? 'Record the agreed score, then start the next round.' :
      pendingAction ? 'Waiting for the room…' : waiting ?
        `Waiting for ${waiting} more ${waiting === 1 ? 'vote' : 'votes'}` : 'Everyone is in. Reveal when ready.';
    const most = Math.max(1, ...counts.values());
    tally.replaceChildren(...[...counts]
      .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
      .map(([score, count]) => {
        const item = document.createElement('li');
        const value = document.createElement('span');
        value.className = 'tally-score';
        value.textContent = score;
        const separator = document.createElement('span');
        separator.className = 'visually-hidden';
        separator.textContent = ': ';
        const track = document.createElement('span');
        track.className = 'tally-track';
        track.setAttribute('aria-hidden', 'true');
        const bar = document.createElement('span');
        bar.className = 'tally-bar';
        bar.style.width = `${count / most * 100}%`;
        track.append(bar);
        const total = document.createElement('span');
        total.className = 'tally-count';
        total.textContent = `${count} ${count === 1 ? 'vote' : 'votes'}`;
        item.append(value, separator, track, total);
        return item;
      }));
  }

  function send(action) {
    if (failed || socket.readyState !== WebSocket.OPEN) {
      fail('You were disconnected from the room. Try again to rejoin.');
      return;
    }
    if (pendingAction ||
        (action.type === 'vote' && (snapshot.revealed || !fibonacci.includes(action.value))) ||
        (action.type === 'reveal' && !canReveal()) ||
        (action.type === 'reset' && (snapshot.hostId !== userId || !snapshot.revealed))) {
      roundError.textContent = 'That action is not available in the current round.';
      return;
    }
    roundError.textContent = '';
    socket.send(JSON.stringify(action));
    if (action.type === 'vote') {
      previousSelection = selection;
      selection = action.value;
    } else {
      pendingAction = action.type;
    }
    renderRound();
    if (action.type !== 'vote') roundStatus.focus();
  }

  const connectionError = 'Could not connect to the room. Check your connection and try again. The room may be full or the service temporarily unavailable.';
  try {
    socket = new WebSocket(endpoint);
  } catch {
    fail(connectionError);
    return;
  }

  timeout = setTimeout(() => fail('The room took too long to respond. Try again.'), 60000);
  socket.addEventListener('error', () => {
    if (!joined) fail(connectionError);
  });
  socket.addEventListener('close', () => fail(joined ?
    'You were disconnected from the room. Try again to rejoin.' : connectionError));
  socket.addEventListener('message', ({ data }) => {
    if (failed) return;
    let message;
    try {
      message = JSON.parse(data);
    } catch {
      fail('The room service sent an unreadable response. Try again.');
      return;
    }

    if (message?.type === 'error' && typeof message.message === 'string') {
      if (!joined) {
        fail(`${message.message}. Try again.`);
        return;
      }
      const voteRejected = !pendingAction && !snapshot.revealed;
      if (voteRejected) {
        const hasVote = snapshot.users.some((user) => user.id === userId && user.hasVoted);
        selection = hasVote ? previousSelection : undefined;
        previousSelection = undefined;
      }
      pendingAction = undefined;
      roundError.textContent = voteRejected ?
        `${message.message}. Select a card to retry your vote.` : message.message;
      renderRound();
    } else if (message?.type === 'welcome' && typeof message.userId === 'string') {
      userId = message.userId;
    } else if (message?.type === 'state') {
      const { users, hostId, revealed, votes } = message;
      if (!userId || typeof hostId !== 'string' || !Array.isArray(users) ||
          typeof revealed !== 'boolean' || (revealed ?
            !votes || typeof votes !== 'object' || Array.isArray(votes) ||
              !Object.values(votes).every((vote) => typeof vote === 'string') : votes !== null) ||
          !users.every((user) => typeof user?.id === 'string' && typeof user.name === 'string' &&
            typeof user.hasVoted === 'boolean') ||
          !users.some((user) => user.id === userId)) {
        fail('The room service did not confirm your place in the room. Try again.');
        return;
      }

      const previousVotes = snapshot && !snapshot.revealed && !revealed ?
        new Map(snapshot.users.map((user) => [user.id, user.hasVoted])) : undefined;
      const justRevealed = snapshot && !snapshot.revealed && revealed;
      if (justRevealed) revealedAt = performance.now();
      if (snapshot && snapshot.revealed !== revealed) {
        selection = revealed && Object.hasOwn(votes, userId) ? votes[userId] : undefined;
        previousSelection = undefined;
        pendingAction = undefined;
        roundError.textContent = '';
        if (!revealed) {
          recordForm.reset();
          recordStatus.textContent = '';
        }
      }
      snapshot = message;
      if (!revealed) {
        revealedVotes = new Map();
      } else {
        for (const [id, vote] of Object.entries(votes)) {
          const name = users.find((user) => user.id === id)?.name;
          if (name !== undefined && !revealedVotes.has(id)) revealedVotes.set(id, { name, vote });
        }
      }
      renderRound();
      for (const user of users) {
        if (user.hasVoted && previousVotes?.get(user.id) === false) flyChip(user.id);
      }
      if (justRevealed) {
        playRevealSound();
        setTimeout(() => {
          if (!failed) renderRound();
        }, spinLength);
      }

      if (!joined) {
        joined = true;
        activeRound = { send };
        page.classList.add('in-room');
        roundError.textContent = '';
        clearTimeout(timeout);
        const shareUrl = new URL(startUrl);
        shareUrl.searchParams.set('room', roomId);
        inviteLink.value = shareUrl.href;
        showRoomQr(false);
        copyStatus.textContent = '';
        ownRole.textContent = role;
        form.hidden = true;
        roomPanel.hidden = false;
        status.textContent = '';
        roomHeading.focus();
      }
    }
  });
});

// ==== CAA-13: standings pop-out bridge (keep below the moved code) ====
// The pop-out only ever receives ranks, labels and chip totals; results, notes, the brief, roles and votes stay here.
const openStandingsButton = document.querySelector('#open-standings');
const openStandingsStatus = document.querySelector('#open-standings-status');
// postMessage cannot target the opaque origin of a file:// page.
const canMessageStandings = location.protocol !== 'file:' && location.origin !== 'null';
let standingsWindow = null;
let latestStandings = null;

function sendStandings() {
  if (!canMessageStandings || !latestStandings || !standingsWindow || standingsWindow.closed) return;
  try {
    standingsWindow.postMessage(latestStandings, location.origin);
  } catch {
    // The pop-out may have navigated away; the room keeps working without it.
  }
}

function publishStandings(rows, tickets) {
  latestStandings = {
    source: 'planning-poker',
    type: 'standings',
    tickets,
    rows: rows.map(({ rank, label, total }) => ({ rank, label, total })),
  };
  sendStandings();
}

openStandingsButton.addEventListener('click', () => {
  if (standingsWindow && !standingsWindow.closed) {
    standingsWindow.focus();
    sendStandings();
  } else {
    standingsWindow = window.open('standings.html', 'planning-poker-standings');
  }
  if (!standingsWindow) {
    openStandingsStatus.textContent = 'The standings tab was blocked. Allow pop-ups for this page and try again.';
  } else if (!canMessageStandings) {
    openStandingsStatus.textContent = 'The standings tab can only update when this page is hosted or served locally.';
  } else {
    openStandingsStatus.textContent = 'Standings tab open. It updates each time you record a ticket.';
  }
});

window.addEventListener('message', (event) => {
  if (!canMessageStandings || event.origin !== location.origin || !standingsWindow ||
      event.source !== standingsWindow) return;
  if (event.data?.source === 'planning-poker' && event.data.type === 'standings-ready') sendStandings();
});
