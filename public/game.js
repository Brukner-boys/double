const socket = io();

// --- מצב לקוח ---
let me = { id: null, name: '', isHost: false };
let roomCode = null;
let currentCardB = null;   // הקלף שעליו לוחצים
let lockedUntil = 0;

// --- עזרי DOM ---
const $ = (id) => document.getElementById(id);
function show(screenId) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  $(screenId).classList.add('active');
}

socket.on('connect', () => { me.id = socket.id; });

// ==================== מסך בית ====================
$('createBtn').addEventListener('click', () => {
  const name = $('nameInput').value.trim();
  if (!name) return showHomeError('הכניסו שם קודם');
  socket.emit('createRoom', name, (res) => {
    if (!res.ok) return showHomeError(res.error || 'שגיאה');
    me.name = name;
    me.isHost = res.youAreHost;
    roomCode = res.code;
    enterLobby();
  });
});

$('joinBtn').addEventListener('click', doJoin);
$('codeInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') doJoin(); });

function doJoin() {
  const name = $('nameInput').value.trim();
  const code = $('codeInput').value.trim().toUpperCase();
  if (!name) return showHomeError('הכניסו שם קודם');
  if (code.length !== 4) return showHomeError('קוד חדר הוא 4 תווים');
  socket.emit('joinRoom', { name, code }, (res) => {
    if (!res.ok) return showHomeError(res.error || 'שגיאה');
    me.name = name;
    me.isHost = res.youAreHost;
    roomCode = res.code;
    enterLobby();
  });
}

function showHomeError(msg) { $('homeError').textContent = msg; }

function enterLobby() {
  $('roomCode').textContent = roomCode;
  show('screen-lobby');
}

// ==================== לובי ====================
$('copyCodeBtn').addEventListener('click', () => {
  navigator.clipboard && navigator.clipboard.writeText(roomCode);
  $('copyCodeBtn').textContent = 'הועתק!';
  setTimeout(() => ($('copyCodeBtn').textContent = 'העתק'), 1500);
});

$('startBtn').addEventListener('click', () => socket.emit('startGame'));
$('leaveBtn').addEventListener('click', leaveToHome);
$('leaveBtn2').addEventListener('click', leaveToHome);

function leaveToHome() {
  socket.emit('leaveRoom');
  roomCode = null;
  show('screen-home');
}

socket.on('lobbyUpdate', (data) => {
  roomCode = data.code;
  me.isHost = data.players.some((p) => p.id === me.id && p.isHost);
  renderLobbyPlayers(data.players);

  const startBtn = $('startBtn');
  startBtn.hidden = !me.isHost;
  startBtn.disabled = !me.isHost || data.players.length < 1;
  $('waitHostMsg').hidden = me.isHost;

  // אם חזרנו ללובי אחרי משחק
  if (data.state === 'lobby') {
    $('playAgainBtn').hidden = !me.isHost;
    $('waitHostEnd').hidden = me.isHost;
    if (!$('screen-game').classList.contains('active')) show('screen-lobby');
  }
});

function renderLobbyPlayers(players) {
  const ul = $('lobbyPlayers');
  ul.innerHTML = '';
  players.forEach((p) => {
    const li = document.createElement('li');
    if (p.id === me.id) li.classList.add('me');
    li.innerHTML = `<span>${p.isHost ? '<span class="crown">👑</span> ' : ''}${escapeHtml(p.name)}${p.id === me.id ? ' (אתה)' : ''}</span>`;
    ul.appendChild(li);
  });
}

// ==================== משחק ====================
socket.on('gameStarted', () => {
  show('screen-game');
  $('feedback').textContent = '';
  $('feedback').className = 'feedback';
});

socket.on('newPair', (data) => {
  currentCardB = data.cardB;
  lockedUntil = 0;
  $('cardB').classList.remove('locked');
  $('statusMsg').textContent = `מצאו את הסמל המשותף!  (קלפים שנותרו: ${data.remaining})`;
  $('feedback').textContent = '';
  $('feedback').className = 'feedback';
  renderCard($('cardA'), data.cardA, false);
  renderCard($('cardB'), data.cardB, true);
});

socket.on('roundResult', (data) => {
  updateScoreboard(data.scores);
  // הדגשת הסמל הנכון על שני הקלפים
  highlightSymbol($('cardA'), data.symbolId, 'correct');
  highlightSymbol($('cardB'), data.symbolId, 'correct');

  const fb = $('feedback');
  if (data.winnerId === me.id) {
    fb.textContent = '✓ כל הכבוד! נקודה לך';
    fb.className = 'feedback good';
  } else {
    fb.textContent = `${data.winnerName} היה מהיר יותר!`;
    fb.className = 'feedback bad';
  }
  $('cardB').classList.add('locked'); // נעילת לחיצות עד הזוג הבא
});

socket.on('wrongPick', (data) => {
  lockedUntil = data.until;
  const fb = $('feedback');
  fb.textContent = '✗ טעות! המתן רגע...';
  fb.className = 'feedback bad';
  $('cardB').classList.add('locked');
  const remaining = data.until - Date.now();
  setTimeout(() => {
    if (Date.now() >= lockedUntil) {
      $('cardB').classList.remove('locked');
      fb.textContent = '';
      fb.className = 'feedback';
    }
  }, Math.max(0, remaining));
});

function pickSymbol(symbolId, el) {
  if (Date.now() < lockedUntil) return;
  socket.emit('pickSymbol', symbolId);
}

// ---- רינדור קלף ----
// פריסה: 7 סמלים בטבעת + 1 במרכז, עם ריצוד, סיבוב וגודל אקראיים.
function renderCard(container, symbols, clickable) {
  container.innerHTML = '';
  const size = container.clientWidth || 320;
  const center = size / 2;

  const positions = layoutPositions(symbols.length, size);

  symbols.forEach((symId, i) => {
    const span = document.createElement('span');
    span.className = 'sym';
    span.textContent = SYMBOLS[symId];
    span.dataset.sym = symId;

    const pos = positions[i];
    const scale = 0.8 + Math.random() * 0.9;      // גודל אקראי
    const rot = Math.floor(Math.random() * 360);  // סיבוב אקראי
    const fontSize = size * 0.11;

    span.style.fontSize = fontSize + 'px';
    span.style.left = (pos.x) + 'px';
    span.style.top = (pos.y) + 'px';
    span.style.transform = `translate(-50%, -50%) rotate(${rot}deg) scale(${scale})`;

    if (clickable) {
      span.addEventListener('click', () => pickSymbol(symId, span));
    }
    container.appendChild(span);
  });
}

// מחזיר מיקומים בתוך העיגול: מרכז + טבעת עם ריצוד.
function layoutPositions(n, size) {
  const c = size / 2;
  const ringR = size * 0.32;
  const positions = [];
  // סמל מרכזי
  positions.push({ x: c + jitter(size * 0.05), y: c + jitter(size * 0.05) });
  // שאר הסמלים בטבעת
  const ringCount = n - 1;
  const startAngle = Math.random() * Math.PI * 2;
  for (let i = 0; i < ringCount; i++) {
    const angle = startAngle + (i / ringCount) * Math.PI * 2;
    const r = ringR + jitter(size * 0.04);
    positions.push({
      x: c + Math.cos(angle) * r + jitter(size * 0.03),
      y: c + Math.sin(angle) * r + jitter(size * 0.03),
    });
  }
  return positions;
}
function jitter(amount) { return (Math.random() - 0.5) * 2 * amount; }

function highlightSymbol(container, symId, cls) {
  const el = container.querySelector(`.sym[data-sym="${symId}"]`);
  if (el) el.classList.add(cls);
}

function updateScoreboard(players) {
  const sb = $('scoreboard');
  sb.innerHTML = '';
  players.forEach((p) => {
    const chip = document.createElement('div');
    chip.className = 'score-chip' + (p.id === me.id ? ' me' : '');
    chip.innerHTML = `<span>${escapeHtml(p.name)}</span><span class="num">${p.score}</span>`;
    sb.appendChild(chip);
  });
}

// ==================== סיום ====================
socket.on('gameOver', (data) => {
  show('screen-end');
  const winnerBox = $('winnerBox');
  if (data.winners.length === 0) {
    winnerBox.textContent = 'אין מנצח';
  } else if (data.winners.length === 1) {
    winnerBox.textContent = `🏆 ${data.winners[0]} ניצח!`;
  } else {
    winnerBox.textContent = `🏆 תיקו: ${data.winners.join(', ')}`;
  }

  const ul = $('finalScores');
  ul.innerHTML = '';
  data.players.forEach((p, idx) => {
    const li = document.createElement('li');
    if (p.id === me.id) li.classList.add('me');
    const medal = ['🥇', '🥈', '🥉'][idx] || '';
    li.innerHTML = `<span>${medal} ${escapeHtml(p.name)}</span><span class="pscore">${p.score}</span>`;
    ul.appendChild(li);
  });

  $('playAgainBtn').hidden = !me.isHost;
  $('waitHostEnd').hidden = me.isHost;
});

$('playAgainBtn').addEventListener('click', () => socket.emit('playAgain'));

// ==================== עזר ====================
function escapeHtml(s) {
  return (s || '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}
